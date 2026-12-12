import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import {spawnSync} from './safe-spawn.mjs';
import {SHELL_ASSET_RE} from '../check-content-hotfix-gate.mjs';
import {isDeskContentPath} from './desk-content-paths.mjs';

export const DESK_VARIANT_KIND='desk-baseline-shell-variant-v1';
export const DESK_BASELINE_ORIGINS=Object.freeze({staging:'https://website-origin.staging.vaultsparkstudios.com',production:'https://vaultsparkstudios-website.pages.dev'});
export const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const sri=bytes=>'sha384-'+crypto.createHash('sha384').update(bytes).digest('base64');
const need=(ok,message)=>{if(!ok)throw Error('desk-variant:'+message);};
const H=/^[a-f0-9]{64}$/,G=/^[a-f0-9]{40}$/;
const canonical=value=>JSON.stringify(value);
const text=bytes=>{const t=Buffer.from(bytes).toString('utf8');need(Buffer.from(t).equals(Buffer.from(bytes)),'invalid-utf8');return t;};
const safePath=p=>typeof p==='string'&&!p.includes('\\')&&!p.startsWith('/')&&!p.split('/').some(x=>!x||x==='.'||x==='..');

// Attribute offsets refer to the ORIGINAL string. No DOM serialization or raw-text rewrite.
function attributes(tag,start){
 const result=new Map();let i=/^<\s*[a-z][\w:-]*/i.exec(tag)?.[0].length;need(i!==undefined,'tag-name');
 while(i<tag.length){while(/[\t\n\f\r ]/.test(tag[i]||'')&&i<tag.length)i++;if(i>=tag.length||tag[i]==='>'||tag[i]==='/')break;
  const m=/^[^\t\n\f\r =<>\/'"]+/.exec(tag.slice(i));need(m,'attribute-name');const name=m[0].toLowerCase();i+=m[0].length;while(/[\t\n\f\r ]/.test(tag[i]||'')&&i<tag.length)i++;
  let value=null,a=i,b=i;if(tag[i]==='='){i++;while(/[\t\n\f\r ]/.test(tag[i]||'')&&i<tag.length)i++;const q=tag[i];need(q==='"'||q==="'",'unquoted-attribute');a=++i;b=tag.indexOf(q,i);need(b>=0,'attribute-quote');value=tag.slice(a,b);i=b+1;}
  need(!result.has(name),'duplicate-attribute');result.set(name,{value,start:start+a,end:start+b});
 }
 return result;
}
export function htmlLoadingTags(html){
 const rows=[];let i=0;
 while(i<html.length){const start=html.indexOf('<',i);if(start<0)break;if(html.startsWith('<!--',start)){const end=html.indexOf('-->',start+4);need(end>=0,'unterminated-comment');i=end+3;continue;}
  let q=null,end=start+1;for(;end<html.length;end++){const c=html[end];if(q){if(c===q)q=null;}else if(c==='"'||c==="'")q=c;else if(c==='>')break;}need(end<html.length,'unterminated-tag');end++;
  const tag=html.slice(start,end),name=/^<([a-z][\w:-]*)\b/i.exec(tag)?.[1].toLowerCase();i=end;if(!name)continue;
  const attrs=attributes(tag,start);need(name!=='base'||!attrs.has('href'),'base-url-not-supported');rows.push({name,start,end,tag,attrs});
  if(['script','style','textarea','title'].includes(name)){const close=new RegExp('</'+name+'[\\t\\n\\f\\r ]*>','ig');close.lastIndex=end;const found=close.exec(html);need(found,'unterminated-raw-text');i=close.lastIndex;}
 }
 return rows;
}
function resolved(value,file,origin){need(typeof value==='string'&&value.length<=2048,'url-shape');const u=new URL(value,new URL('/'+file,origin));return u;}
export function resolvedLocalAssetRefs(html,file,origin){
 const refs=new Set();for(const tag of htmlLoadingTags(html))for(const name of ['src','href']){const attr=tag.attrs.get(name);if(!attr?.value)continue;const u=resolved(attr.value,file,origin);if(u.origin===origin&&/\.(js|mjs|css|woff2?|png|jpg|jpeg|webp|svg|ico|avif)$/i.test(u.pathname))refs.add(u.pathname.slice(1));}return [...refs].sort();
}
function assetMaps(raw){const value=JSON.parse(text(raw));need(value?.schemaVersion==='1.0'&&value.assets&&typeof value.assets==='object','shell-manifest-shape');const byPath=new Map(),byKey=new Map();
 for(const [key,row]of Object.entries(value.assets)){need(row&&typeof row.source==='string'&&safePath(row.source)&&safePath(row.path),'shell-row');need(!byPath.has(row.path),'duplicate-shell-path');need(![...byKey.values()].some(x=>x.source===row.source),'duplicate-shell-source');const r={key,...row};byPath.set(row.path,r);byKey.set(key,r);}return {byPath,byKey};
}
// Isolated staging may differ from Git only in the compiled bytes of known shells:
// the same logical shells from the same sources, each at a content-addressed path.
export function requireObservedStagingShells({observedManifest,gitManifest}){
 const observed=assetMaps(observedManifest).byKey,git=assetMaps(gitManifest).byKey;need(observed.size===git.size,'staging-shell-set');
 for(const [key,row]of git){const other=observed.get(key);need(other&&other.source===row.source&&path.posix.dirname(other.path)===path.posix.dirname(row.path)&&path.posix.extname(other.path)===path.posix.extname(row.path),'staging-shell-identity');need(SHELL_ASSET_RE.test(other.path)||other.path===row.path||/\.shell-[a-f0-9]{6,}\.(js|css)$/.test(other.path),'staging-shell-address');}
}
function checkedAsset(row,read){need(SHELL_ASSET_RE.test(row.path),'baseline-asset-kind');const m=/\.shell-([a-f0-9]+)\.(js|css)$/.exec(row.path);need(typeof row.hash==='string'&&m&&m[1]===row.hash,'shell-prefix');const raw=Buffer.from(read(row.path));need(raw.length>0&&raw.length<=15*1024*1024,'shell-byte-bound');const sha256=digest(raw);need(sha256.startsWith(row.hash),'shell-content-address');return {key:row.key,source:row.source,path:row.path,bytes:raw.length,sha256,sri:sri(raw)};}
function transformHtml(raw,file,{origin,sourceMap,baselineMap,readSource,readBaseline}){
 const html=text(raw),changes=[],spans=[],assets=new Map(),sourceAssets=new Map();
 for(const tag of htmlLoadingTags(html)){
  const name=tag.name==='script'?'src':tag.name==='link'?'href':null;if(!name)continue;const ref=tag.attrs.get(name);if(!ref?.value)continue;const u=resolved(ref.value,file,origin);
  if(!SHELL_ASSET_RE.test(u.pathname.slice(1)))continue;
  need(u.origin===origin&&!u.username&&!u.password&&!u.search&&!u.hash&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref.value),'nonlocal-shell-reference');
  const current=u.pathname.slice(1),source=sourceMap.byPath.get(current)||baselineMap.byPath.get(current);need(source,'unmapped-source-shell');const target=baselineMap.byKey.get(source.key);need(target&&target.source===source.source&&path.posix.extname(target.path)===path.posix.extname(current),'logical-shell-mismatch');
  const actual=checkedAsset(target,readBaseline);assets.set(actual.path,actual);const oldIntegrity=tag.attrs.get('integrity');if(oldIntegrity){need(oldIntegrity.value===sri(Buffer.from(current===target.path?readBaseline(current):readSource(current))),'source-sri-mismatch');}
  if(current===target.path)continue;
  const sourceActual=checkedAsset(source,readSource);sourceAssets.set(sourceActual.path,sourceActual);
  const prefix=ref.value.slice(0,ref.value.lastIndexOf('/')+1),next=prefix+path.posix.basename(target.path);need(resolved(next,file,origin).pathname==='/'+target.path,'relative-url-resolution');
  spans.push({start:ref.start,end:ref.end,value:next});if(oldIntegrity)spans.push({start:oldIntegrity.start,end:oldIntegrity.end,value:actual.sri});else{const at=tag.end-(tag.tag.endsWith('/>')?2:1);spans.push({start:at,end:at,value:' integrity="'+actual.sri+'"'});}
  changes.push({logicalKey:source.key,source:source.source,from:current,to:target.path,beforeUrl:ref.value,afterUrl:next,beforeIntegrity:oldIntegrity?.value??null,afterIntegrity:actual.sri});
 }
 let result=html,last=html.length;for(const s of spans.sort((a,b)=>b.start-a.start)){need(s.end<=last&&s.start<=s.end,'overlapping-spans');result=result.slice(0,s.start)+s.value+result.slice(s.end);last=s.start;}
 return {bytes:Buffer.from(result),changes,assets:[...assets.values()],sourceAssets:[...sourceAssets.values()]};
}
export function prepareDeskVariant({role,sourceCommit,paths,sourceManifest,baselineMarker,baselineManifest,readSource,readBaseline}){
 const origin=DESK_BASELINE_ORIGINS[role];need(origin&&G.test(sourceCommit),'role-source');const marker=JSON.parse(text(baselineMarker));need(G.test(marker.sha||''),'baseline-marker');const sourceMap=assetMaps(sourceManifest),baselineMap=assetMaps(baselineManifest),ordered=[...new Set(paths)].sort();need(ordered.length>0&&ordered.length===paths.length&&ordered.every(p=>safePath(p)&&isDeskContentPath(p)&&!SHELL_ASSET_RE.test(p)&&!p.endsWith('.js')),'existing-desk-path-policy');
 const files={},rows=[],assetRows=new Map(),sourceAssetRows=new Map();for(const file of ordered){const source=Buffer.from(readSource(file));need(source.length<=15*1024*1024,'source-byte-bound');const t=file.endsWith('.html')?transformHtml(source,file,{origin,sourceMap,baselineMap,readSource,readBaseline}):{bytes:source,changes:[],assets:[]};files[file]=t.bytes;for(const a of t.assets)assetRows.set(a.path,a);for(const a of t.sourceAssets||[])sourceAssetRows.set(a.path,a);rows.push({file,sourceSha256:digest(source),sourceBytes:source.length,preparedSha256:digest(t.bytes),preparedBytes:t.bytes.length,changes:t.changes});}
 const body={kind:DESK_VARIANT_KIND,schemaVersion:1,role,origin,sourceCommit,baseline:{sha:marker.sha,markerSha256:digest(baselineMarker),shellManifestSha256:digest(baselineManifest)},sourceManifestSha256:digest(sourceManifest),rows,assets:[...assetRows.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),sourceAssets:[...sourceAssetRows.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),rawSourceEqual:rows.every(r=>r.sourceSha256===r.preparedSha256)};const plan={...body,id:digest(Buffer.from(canonical(body)))};return {plan,files};
}
export function validateDeskVariant(plan,{role,sourceCommit,readSource,readPrepared,readBaseline,baselineMarker,baselineManifest,verifyBaselineInPrepared=false}={}){
 need(plan?.kind===DESK_VARIANT_KIND&&plan.schemaVersion===1&&plan.role===role&&plan.origin===DESK_BASELINE_ORIGINS[role]&&plan.sourceCommit===sourceCommit,'plan-role-source');const {id,...body}=plan;need(H.test(id||'')&&digest(Buffer.from(canonical(body)))===id,'plan-id');need(G.test(plan.baseline?.sha||'')&&H.test(plan.baseline.markerSha256)&&H.test(plan.baseline.shellManifestSha256)&&H.test(plan.sourceManifestSha256),'plan-baseline');
 need(Array.isArray(plan.rows)&&plan.rows.length>0&&new Set(plan.rows.map(r=>r.file)).size===plan.rows.length,'plan-paths');
 for(const row of plan.rows){need(safePath(row.file)&&isDeskContentPath(row.file)&&!SHELL_ASSET_RE.test(row.file)&&!row.file.endsWith('.js'),'plan-path-policy');need(H.test(row.sourceSha256)&&H.test(row.preparedSha256),'plan-file-hash');}
 if(readSource||readPrepared){
  need(readSource&&readPrepared&&readBaseline&&baselineMarker&&baselineManifest,'complete-rederivation-inputs');
  need(digest(baselineMarker)===plan.baseline.markerSha256&&digest(baselineManifest)===plan.baseline.shellManifestSha256,'baseline-input-drift');
  need(Buffer.from(readBaseline('assets/shell-manifest.json')).equals(Buffer.from(baselineManifest)),'baseline-git-manifest-drift');
  const derived=prepareDeskVariant({role,sourceCommit,paths:plan.rows.map(r=>r.file),sourceManifest:readSource('assets/shell-manifest.json'),baselineMarker,baselineManifest,readSource,readBaseline});
  need(canonical(derived.plan)===canonical(plan),'plan-rederivation');
  for(const row of plan.rows)need(Buffer.from(readPrepared(row.file)).equals(derived.files[row.file]),'prepared-drift');
  if(verifyBaselineInPrepared){need(digest(readPrepared('assets/shell-manifest.json'))===plan.baseline.shellManifestSha256,'dist-baseline-manifest');for(const a of plan.assets)need(digest(readPrepared(a.path))===a.sha256,'dist-baseline-asset');}
 }
 return plan;
}

// Read-only composition for existing consumers. The transform above remains pure.
export function loadDeskVariant({root,planFile,candidateRoot,role}){
 const sourceRoot=fs.realpathSync(path.resolve(root)),file=path.resolve(sourceRoot,planFile),preparedRoot=fs.realpathSync(path.resolve(candidateRoot));
 need(file.startsWith(path.join(sourceRoot,'.cache')+path.sep)&&preparedRoot!==sourceRoot,'private-plan-and-prepared-root');
 const readOwned=(base,relative)=>{need(safePath(relative),'owned-read-path');const target=path.join(base,relative),st=fs.lstatSync(target);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&fs.realpathSync(target)===target,'owned-read-file');need(st.size<=15*1024*1024,'owned-read-bound');return fs.readFileSync(target);};
 const planDir=path.dirname(file),raw=readOwned(planDir,path.basename(file)),plan=JSON.parse(text(raw)),cached=new Map();
 const git=(args,binary=false)=>{const r=spawnSync('git',args,{cwd:sourceRoot,encoding:binary?null:'utf8',windowsHide:true,timeout:15000,maxBuffer:16*1024*1024});need(r.status===0,'git-read');return binary?Buffer.from(r.stdout):r.stdout.trim();};
 const head=()=>git(['rev-parse','HEAD']);const sourceCommit=head();need(sourceCommit===plan.sourceCommit,'current-source-head');
 const blob=(g,f)=>{need(G.test(g)&&safePath(f),'git-blob-path');const k=g+':'+f;if(!cached.has(k))cached.set(k,git(['show',k],true));return cached.get(k);};
 const readSource=f=>blob(sourceCommit,f),observedRoot=path.join(planDir,'inputs','observed'),hasObserved=fs.existsSync(observedRoot),readBaseline=f=>hasObserved?readOwned(observedRoot,f):blob(plan.baseline.sha,f),readPrepared=f=>readOwned(preparedRoot,f);
 need(!hasObserved||role==='staging','observed-baseline-is-staging-only');
 if(hasObserved)requireObservedStagingShells({observedManifest:readBaseline('assets/shell-manifest.json'),gitManifest:blob(plan.baseline.sha,'assets/shell-manifest.json')});
 const verifyBaselineInPrepared=role==='production'&&preparedRoot!==path.join(planDir,'files');
 const revalidate=()=>{need(head()===sourceCommit,'current-source-head');requireDeskBaselineHistory(JSON.parse(text(readOwned(planDir,'inputs/baseline-marker.json'))),sourceCommit,(from,to)=>spawnSync('git',['merge-base','--is-ancestor',from,to],{cwd:sourceRoot,windowsHide:true,timeout:15000}).status===0);need(readOwned(planDir,path.basename(file)).equals(raw),'plan-file-drift');return validateDeskVariant(plan,{role,sourceCommit,readSource,readPrepared,readBaseline,baselineMarker:readOwned(planDir,'inputs/baseline-marker.json'),baselineManifest:readOwned(planDir,'inputs/baseline-shell-manifest.json'),verifyBaselineInPrepared});};
 revalidate();return {plan,readPrepared,revalidate};
}

export function referencedBaselineAssets({role,paths,sourceManifest,baselineManifest,readSource}) {
 const origin=DESK_BASELINE_ORIGINS[role];need(origin,'role');const source=assetMaps(sourceManifest),baseline=assetMaps(baselineManifest),selected=new Set();
 for(const file of paths.filter(p=>p.endsWith('.html')))for(const tag of htmlLoadingTags(text(readSource(file)))){
  const attr=tag.name==='script'?tag.attrs.get('src'):tag.name==='link'?tag.attrs.get('href'):null;if(!attr?.value)continue;const u=resolved(attr.value,file,origin);if(!SHELL_ASSET_RE.test(u.pathname.slice(1)))continue;
  need(u.origin===origin&&!u.search&&!u.hash&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(attr.value),'nonlocal-shell-reference');const row=source.byPath.get(u.pathname.slice(1))||baseline.byPath.get(u.pathname.slice(1));need(row,'unmapped-source-shell');const target=baseline.byKey.get(row.key);need(target&&target.source===row.source&&path.posix.extname(target.path)===path.posix.extname(row.path),'logical-shell-mismatch');selected.add(target.path);
 }
 return [...selected].sort();
}
export function deskVariantAssociation(plan){
 validateDeskVariant(plan,{role:plan.role,sourceCommit:plan.sourceCommit});
 const body={kind:plan.kind,planId:plan.id,sourceCommit:plan.sourceCommit,role:plan.role,origin:plan.origin,baseline:plan.baseline,sourceManifestSha256:plan.sourceManifestSha256,sourceRows:plan.rows.map(r=>({file:r.file,sha256:r.sourceSha256,bytes:r.sourceBytes})),preparedRows:plan.rows.map(r=>({file:r.file,sha256:r.preparedSha256,bytes:r.preparedBytes})),baselineAssets:plan.assets,sourceAssets:plan.sourceAssets,rawSourceEqual:plan.rawSourceEqual};
 return {...body,associationSha256:digest(Buffer.from(canonical(body)))};
}
export function writeDeskVariantArtifact({root,prepared,baselineMarker,baselineManifest,observed=null}){
 const base=fs.realpathSync(path.resolve(root)),{plan,files}=prepared;validateDeskVariant(plan,{role:plan.role,sourceCommit:plan.sourceCommit});
 const relative='.cache/desk-content-variants/'+plan.role+'/'+plan.id,dir=path.join(base,relative);
 const ensure=directory=>{const rel=path.relative(base,directory);need(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel),'artifact-output-scope');let current=base;for(const part of rel.split(path.sep)){current=path.join(current,part);if(!fs.existsSync(current))fs.mkdirSync(current);const st=fs.lstatSync(current);need(st.isDirectory()&&!st.isSymbolicLink()&&fs.realpathSync(current)===current,'artifact-output-directory');}};
 const write=(file,bytes)=>{ensure(path.dirname(file));if(fs.existsSync(file)){const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&fs.readFileSync(file).equals(bytes),'artifact-existing-drift');}else fs.writeFileSync(file,bytes,{flag:'wx'});};
 for(const r of plan.rows){need(digest(files[r.file])===r.preparedSha256,'artifact-output-hash');write(path.join(dir,'files',r.file),files[r.file]);}
 need(!observed||plan.role==='staging','observed-baseline-is-staging-only');
 if(observed)for(const [file,bytes]of observed){need(safePath(file),'observed-path');write(path.join(dir,'inputs/observed',file),Buffer.from(bytes));}
 write(path.join(dir,'inputs/baseline-marker.json'),Buffer.from(baselineMarker));write(path.join(dir,'inputs/baseline-shell-manifest.json'),Buffer.from(baselineManifest));write(path.join(dir,'plan.json'),Buffer.from(JSON.stringify(plan,null,2)+'\n'));
 return {plan,planFile:path.join(dir,'plan.json'),preparedRoot:path.join(dir,'files'),relativePlanFile:relative+'/plan.json',relativePreparedRoot:relative+'/files'};
}

export function deskVariantStamp(plan){const a=deskVariantAssociation(plan);return {kind:a.kind,role:a.role,planId:a.planId,sourceCommit:a.sourceCommit,baselineSha:a.baseline.sha,baselineMarkerSha256:a.baseline.markerSha256,baselineShellManifestSha256:a.baseline.shellManifestSha256,sourceManifestSha256:a.sourceManifestSha256,sourceSetSha256:digest(Buffer.from(JSON.stringify(a.sourceRows.map(r=>[r.file,r.sha256])))),preparedSetSha256:digest(Buffer.from(JSON.stringify(a.preparedRows.map(r=>[r.file,r.sha256])))),associationSha256:a.associationSha256,rawSourceEqual:a.rawSourceEqual};}

export function requireDeskBaselineHistory(marker,sourceCommit,isAncestor){
 need(G.test(sourceCommit)&&G.test(marker?.sha||'')&&isAncestor(marker.sha,sourceCommit),'baseline-source-ancestry');
 if(marker.contentLaneHead!==undefined&&marker.contentLaneHead!==null)need(G.test(marker.contentLaneHead)&&isAncestor(marker.contentLaneHead,sourceCommit),'existing-content-head-ancestry');
}

// Read-only validation of the typed producer association retained in a verified public content receipt.
export function validateDeskVariantReceipt(receipt){
 try{
  const a=receipt.preparedArtifact,{associationSha256,...body}=a||{};need(H.test(associationSha256||'')&&digest(Buffer.from(JSON.stringify(body)))===associationSha256,'receipt-association-digest');
  need(a.kind===DESK_VARIANT_KIND&&a.role==='production'&&a.origin===DESK_BASELINE_ORIGINS.production&&G.test(a.sourceCommit)&&a.sourceCommit===receipt.contentLaneHead&&a.baseline.sha===receipt.baselineSha&&G.test(a.baseline.sha)&&H.test(a.planId)&&H.test(a.baseline.markerSha256)&&H.test(a.baseline.shellManifestSha256)&&H.test(a.sourceManifestSha256),'receipt-role-source');
  const source=a.sourceRows,prepared=a.preparedRows;need(Array.isArray(source)&&Array.isArray(prepared)&&prepared.length>0&&source.length===prepared.length&&receipt.promotedCount===prepared.length,'receipt-row-count');
  const paths=prepared.map(r=>r.file);need(new Set(paths).size===paths.length&&JSON.stringify(paths)===JSON.stringify([...paths].sort())&&paths.every(p=>safePath(p)&&isDeskContentPath(p)&&!SHELL_ASSET_RE.test(p)&&!p.endsWith('.js')),'receipt-path-policy');
  for(const [i,r]of prepared.entries()){const src=source[i];need(src.file===r.file&&H.test(r.sha256)&&H.test(src.sha256)&&Number.isSafeInteger(r.bytes)&&r.bytes>=0&&r.bytes<=15*1024*1024&&Number.isSafeInteger(src.bytes)&&src.bytes>=0&&src.bytes<=15*1024*1024,'receipt-row');}
  need(a.rawSourceEqual===source.every((r,i)=>r.sha256===prepared[i].sha256&&r.bytes===prepared[i].bytes),'receipt-raw-claim');
  const leaves=prepared.map((r,i)=>({path:r.file,sha256:r.sha256,bytes:r.bytes,sourceSha256:source[i].sha256,sourceBytes:source[i].bytes}));
  need(JSON.stringify(receipt.leaves)===JSON.stringify(leaves)&&receipt.pathSetSha256===digest(Buffer.from(paths.join('\n')))&&receipt.manifestRoot===digest(Buffer.from(leaves.map(r=>`${r.path}\0${r.sha256}\0${r.bytes}`).join('\n'))),'receipt-leaves');
  const v=receipt.verification;need(JSON.stringify(v?.preparedArtifact)===JSON.stringify(a)&&v.contentVerdict==='prepared-exact'&&Array.isArray(v.preparedFiles)&&v.preparedFiles.length===prepared.length,'receipt-live-association');
  for(const [i,r]of prepared.entries()){const rows=v.preparedFiles.filter(x=>x.path===r.file);need(rows.length===1&&rows[0].sourceSha256===source[i].sha256&&rows[0].preparedSha256===r.sha256&&rows[0].liveSha256===r.sha256&&rows[0].bytes===r.bytes&&rows[0].exact===true,'receipt-live-file');if(r.file.endsWith('.html')){const pages=v.pages?.filter(x=>x.path===r.file);need(pages?.length===1&&pages[0].candidateSha256===r.sha256&&pages[0].liveSha256===r.sha256&&pages[0].exact===true,'receipt-live-page');}}
  need(Array.isArray(a.baselineAssets)&&Array.isArray(a.sourceAssets)&&new Set(a.baselineAssets.map(x=>x.path)).size===a.baselineAssets.length,'receipt-assets');
  for(const asset of [...a.baselineAssets,...a.sourceAssets])need(safePath(asset.path)&&SHELL_ASSET_RE.test(asset.path)&&H.test(asset.sha256)&&Number.isSafeInteger(asset.bytes)&&asset.bytes>=0&&asset.bytes<=15*1024*1024&&/^sha384-[A-Za-z0-9+/]{64}$/.test(asset.sri)&&typeof asset.key==='string'&&safePath(asset.source),'receipt-asset-row');
  for(const asset of a.baselineAssets)need(v.assets?.some(x=>x.path===asset.path&&x.sha256===asset.sha256&&x.bytes===asset.bytes),'receipt-live-baseline-asset');
  return true;
 }catch{return false;}
}
