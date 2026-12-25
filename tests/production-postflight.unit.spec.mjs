import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { verifyRollbackSitemap } from '../scripts/lib/production-postflight.mjs';

test('protected rollback requires exact public and deployment sitemap equality', async () => {
  const deployment = 'https://abcd1234.vaultsparkstudios-website.pages.dev';
  const publicOrigin = 'https://vaultsparkstudios.com';
  const xml = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+publicOrigin+'/</loc></url></urlset>';
  const calls = [];
  await verifyRollbackSitemap(deployment, null, async (url, init) => {
    assert.equal(init.redirect, 'error');
    calls.push(url);
    return new Response(xml);
  });
  assert.deepEqual(calls, [publicOrigin+'/sitemap.xml', deployment+'/sitemap.xml']);
  await assert.rejects(verifyRollbackSitemap(deployment, null, async url =>
    new Response(url.startsWith(publicOrigin) ? xml : xml+'\n')), /sitemap-drift/);
  await assert.rejects(verifyRollbackSitemap(deployment, null, async () => new Response('<html/>')), /sitemap-format/);
  await assert.rejects(verifyRollbackSitemap(deployment, null, async () => new Response(xml,{headers:{'cf-mitigated':'challenge'}})), /sitemap-response/);
  await assert.rejects(verifyRollbackSitemap(deployment+'.example.org', null, async () => new Response(xml)), /sitemap-origin/);
});
import {fileURLToPath} from 'node:url';
import {POSTFLIGHT_PATHS,readPublicDomainOrRefusal,PUBLIC_DOMAIN_READS,AUTH_INPUT_ROOTS,PREFLIGHT_CHECKS,deriveAuthInputClosure,productionAuthInputReport,authInputCutClassification,postflightOutputRoot,postflightHash,validateProductionDeployment,validateProductionPreflight,assertMetadataOnlyDelta,servedInventory,applyMetadataOverlay,readProductionWorker,uploadedSourceMapMatches,readProductionInventory,pagesServedPath,assertProductionWorkerUpload,readProductionPages,authReadbackBudget,pauseAuthReadbackBudget,resumeAuthReadbackBudget} from '../scripts/lib/production-postflight.mjs';
import {assertProductionPostflightResult,runProductionPostflight,deriveProductionJourney,deriveJourney,expectedInvestorAllow} from '../scripts/verify-provider-journey.mjs';
import {WEBSITE_SUPABASE_URL} from '../scripts/lib/website-supabase-probe-credential.mjs';
import {deriveProductionIdentityReceipt} from '../scripts/build-identity-migration-receipt.mjs';
import {projectRolloutAuthorization,deriveProductionPostflightProof} from '../scripts/build-release-proof.mjs';
const G='a'.repeat(40),H='b'.repeat(64),V='11111111-1111-4111-8111-111111111111';
const deployment={sourceCommit:G,workerVersionId:V,workerBundleSha256:H,workerMetadataSha256:H,applicationInventorySha256:H,pagesDeploymentId:V,pagesDeploymentUrl:'https://abcd1234.vaultsparkstudios-website.pages.dev',pagesMetadataSha256:H,authInputClosureSha256:H};
const auth={mode:'affected-auth-stage-verified',sourceCommit:G,sourceTreeSha:'c'.repeat(40),stageSealSha256:H,stageNativeSha256:H,installationPayloadSha256:H,productionNativePending:true,fullReleaseAccepted:false};
const row=(file,value)=>({file,bytes:Buffer.byteLength(value),sha256:postflightHash(value)});
test('run output is fixed to exact G/run/attempt and rejects path injection',()=>{
 assert.equal(postflightOutputRoot('/owned',{sourceCommit:G,runId:42,runAttempt:2}),path.join('/owned','.cache','production-postflight',G,'42-2'));
 for(const bad of [{sourceCommit:'../x',runId:42,runAttempt:1},{sourceCommit:G,runId:0,runAttempt:1},{sourceCommit:G,runId:42,runAttempt:1.1}])assert.throws(()=>postflightOutputRoot('/owned',bad));
});
test('deployment source/version/bundle/config/inventory are all required',()=>{
 assert.equal(validateProductionDeployment(deployment,G),deployment);
 for(const k of Object.keys(deployment)){const v={...deployment};delete v[k];assert.throws(()=>validateProductionDeployment(v,G));}
 assert.throws(()=>validateProductionDeployment({...deployment,sourceCommit:'d'.repeat(40)},G));
 assert.throws(()=>validateProductionDeployment({...deployment,passed:true},G));
});
test('exact three metadata paths may differ; every application/path/count delta fails',()=>{
 const before=[row('index.html','app'),...POSTFLIGHT_PATHS.map(f=>row(f,'old'))],after=[row('index.html','app'),...POSTFLIGHT_PATHS.map(f=>row(f,'new'))];
 assert.equal(assertMetadataOnlyDelta(before,after).changes.length,3);
 assert.throws(()=>assertMetadataOnlyDelta(before,[row('index.html','changed'),...after.slice(1)]));
 assert.throws(()=>assertMetadataOnlyDelta(before,after.slice(1)));
 assert.throws(()=>assertMetadataOnlyDelta(before,[...after.slice(0,-1),row('api/arbitrary.json','new')]));
 assert.throws(()=>assertMetadataOnlyDelta(before,[after[0],after[0],...after.slice(2)]));
});
test('overlay preflights complete fixed readset, then preserves application bytes',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vs-postflight-'));
 try{fs.mkdirSync(path.join(dir,'api'));fs.writeFileSync(path.join(dir,'index.html'),'unchanged application');for(const f of POSTFLIGHT_PATHS)fs.writeFileSync(path.join(dir,f),'old');
 const before=servedInventory(dir),outputs=Object.fromEntries(POSTFLIGHT_PATHS.map(f=>[f,Buffer.from(JSON.stringify({publicSafe:true,observed:'actual'}))]));
 const missing={...outputs};delete missing[POSTFLIGHT_PATHS[0]];assert.throws(()=>applyMetadataOverlay(dir,before,missing));assert.equal(fs.readFileSync(path.join(dir,POSTFLIGHT_PATHS[1]),'utf8'),'old');
 assert.equal(applyMetadataOverlay(dir,before,outputs).changes.length,3);assert.equal(fs.readFileSync(path.join(dir,'index.html'),'utf8'),'unchanged application');
 assert.throws(()=>applyMetadataOverlay(dir,before,outputs));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('JSON copies and caller assertions cannot mint execution/upload brands',()=>{
 assert.throws(()=>assertProductionPostflightResult({allFiveLegsPassed:true,cleanupComplete:true}));assert.throws(()=>assertProductionWorkerUpload({workerUploadAssociated:true}));
});
test('rollout projection preserves production pending and rejects caller completion',()=>{
 const p=projectRolloutAuthorization(auth);assert.equal(p.productionNativePending,true);assert.equal(p.fullReleaseAccepted,false);
 assert.throws(()=>projectRolloutAuthorization({...auth,fullReleaseAccepted:true}));assert.throws(()=>projectRolloutAuthorization({...auth,productionNativePending:false}));assert.throws(()=>projectRolloutAuthorization({...auth,hold:false}));
});
function identity(){return {environment:'production',state:'verified',productionEligible:true,blockers:[],generatedAt:'2026-11-13T00:00:00.000Z',bindings:{worker:{sourceCommit:G,versionId:V}}};}
function promotion(){return {reconciled:true,productionPostflight:{sourceCommit:G,fullRemoteAuthClosureObserved:true,fullInventoryBytesObserved:false,customOriginRoutesHeadersShellVerified:true,workerAssociationVerified:true}};}
test('postflight projection keeps source policy hold and original preflight time',()=>{
 const proof=deriveProductionPostflightProof({preflightProof:{generatedAt:'2026-11-12T00:00:00.000Z',promotion:{hold:true},blockers:['identityMigrationVerified','productionPromotionReady','identity:real-provider-e2e-pending']},identityReceipt:identity(),promotionReceipt:promotion(),journeySha256:H,authorization:auth});
 assert.equal(proof.promotion.hold,true);assert.equal(proof.productionPostflight.sourcePolicyHoldPreserved,true);assert.equal(proof.productionPostflight.metadataPublicationPending,true);assert.equal(proof.productionPostflight.fullReleaseAccepted,false);assert.equal(proof.productionPostflight.originalPreflightGeneratedAt,'2026-11-12T00:00:00.000Z');assert.deepEqual(proof.productionPostflight.remainingBlockers,[]);
});
test('postflight cannot borrow stage identity or unknown readback; unrelated blockers remain',()=>{
 const args={preflightProof:{blockers:['canonicalFavicon']},identityReceipt:identity(),promotionReceipt:promotion(),journeySha256:H,authorization:auth};
 assert.deepEqual(deriveProductionPostflightProof(args).productionPostflight.remainingBlockers,['canonicalFavicon']);
 assert.throws(()=>deriveProductionPostflightProof({...args,identityReceipt:{...identity(),environment:'staging'}}));assert.throws(()=>deriveProductionPostflightProof({...args,promotionReceipt:{reconciled:false}}));assert.throws(()=>deriveProductionPostflightProof({...args,identityReceipt:{...identity(),blockers:['pending']}}));
});
test('pure identity production projection uses actual provider association, never local HEAD',()=>{
 const evidence={migrationId:'test',environment:'staging',runtimeUpdates:{databaseMigration:{deployed:true,verification:'passed'},edgeFunction:{deployed:true,verification:'passed'}},rollback:{worker:'prior-version-available',staticSnapshot:'20261113000000',automaticLivenessRollback:true}};
 const journey={signedInCallback:'passed',compatibilitySession:'passed',roleMatrix:{member:'passed',investor:'passed'},revocation:'passed',verifiedAt:'2026-11-13T00:00:00.000Z'};
 const args={evidence,controlPlane:{overall:'ready',planes:{own:{status:'ready'}}},wranglerSource:'',authSource:"issuer: 'https://issuer.example.com', redirectUri: 'https://vaultsparkstudios.com/auth/callback',",hashes:{migration:H,edgeFunction:H},journey,association:{environment:'production',sourceCommit:G,workerVersionId:V,anonymousHealth:'passed'}};
 const result=deriveProductionIdentityReceipt(args);assert.equal(result.receipt.environment,'production');assert.equal(result.receipt.bindings.worker.sourceCommit,G);assert.equal(evidence.environment,'staging');
 assert.throws(()=>deriveProductionIdentityReceipt({...args,association:{...args.association,environment:'staging'}}));
});
test('fixed provider readback refuses split deployment before content/key scope escape',async()=>{
 const calls=[];await assert.rejects(()=>readProductionWorker(deployment,{getSecret:async()=> 'offline-fixture',fetchImpl:async(u,opts)=>{calls.push([u,opts.method]);return new Response(JSON.stringify({success:true,result:{deployments:[{versions:[{version_id:V,percentage:50},{version_id:'22222222-2222-4222-8222-222222222222',percentage:50}]}]}}));}}));
 assert.equal(calls.length,1);assert.match(calls[0][0],/^https:\/\/api.cloudflare.com\/client\/v4\/accounts\/2d737158a4dde61a7a476a9fda51af2f\/workers\/scripts\/vaultspark-security-headers-production\/deployments$/);assert.equal(calls[0][1],'GET');
});
test('immutable version modules preserve canonical bundle identity and bind source bytes',async()=>{
 const resource={bindings:[{name:'OWN',type:'secret_text'}],script:{etag:H},script_runtime:{compatibility_date:'2026-01-01'}},body='export default {fetch(){return new Response("owned")}};',modules=[row('worker.js',body)];
 const settings={bindings:[{name:'OWN',type:'secret_text'}]},expected={...deployment,workerMetadataSha256:postflightHash(JSON.stringify({settings,versionResources:resource})),workerBundleSha256:postflightHash(JSON.stringify(modules))};
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vs-upload-'));fs.writeFileSync(path.join(dir,'worker.js'),body);
 const getFetch=(changed=false,entry=true)=>async u=>{
 if(u.endsWith('/deployments'))return Response.json({success:true,result:{deployments:[{versions:[{version_id:V,percentage:100}]}]}});
 if(u.endsWith('/versions/'+V))return Response.json({success:true,result:{id:V,resources:resource}});
 if(u.endsWith('/settings'))return Response.json({success:true,result:settings});
 assert.equal(u,`https://api.cloudflare.com/client/v4/accounts/2d737158a4dde61a7a476a9fda51af2f/workers/workers/vaultspark-security-headers-production/versions/${V}?include=modules,sourcemaps`);return Response.json({success:true,result:{id:V,main_module:entry?'worker.js':'absent.js',modules:[{name:'worker.js',content_base64:Buffer.from(changed?body+'//changed':body).toString('base64')}]}});
 };
 try{const a=await readProductionWorker(expected,{fetchImpl:getFetch(),getSecret:async()=> 'fixture',bundleDirectory:dir}),b=await readProductionWorker(expected,{fetchImpl:getFetch(),getSecret:async()=> 'fixture',bundleDirectory:dir});assert.deepEqual(a,b);
 await assert.rejects(()=>readProductionWorker(expected,{fetchImpl:getFetch(true),getSecret:async()=> 'fixture',bundleDirectory:dir}));await assert.rejects(()=>readProductionWorker(expected,{fetchImpl:getFetch(false,false),getSecret:async()=> 'fixture'}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('immutable readback refuses wrong identity, mutable-only responses, malformed modules and map changes',async()=>{
 const resource={bindings:[{name:'OWN',type:'secret_text'}]},settings={bindings:[{name:'OWN',type:'secret_text'}]},body='export default {};',map='{"version":3,"sources":[]}';
 const module=(name,text)=>({name,content_base64:Buffer.from(text).toString('base64')});
 const baseline={id:V,main_module:'worker.js',modules:[module('worker.js',body),module('worker.js.map',map)]};
 const rows=[row('worker.js',body),row('worker.js.map',map)];
 const expected={...deployment,workerMetadataSha256:postflightHash(JSON.stringify({settings,versionResources:resource})),workerBundleSha256:postflightHash(JSON.stringify(rows))};
 const read=async(result,options={})=>{let deploymentReads=0;const calls=[];const value=await readProductionWorker(expected,{getSecret:async()=> 'fixture',fetchImpl:async(u,opts)=>{
  calls.push(u);assert.equal(opts.method,'GET');assert.ok(!u.includes('/content/v2'));
  if(u.endsWith('/deployments')){deploymentReads++;return Response.json({success:true,result:{deployments:[{versions:[{version_id:V,percentage:100}]}]}});}
  if(u.endsWith('/versions/'+V))return Response.json({success:true,result:{id:V,resources:resource}});
  if(u.endsWith('/settings'))return Response.json({success:true,result:settings});
  assert.ok(u.endsWith('/versions/'+V+'?include=modules,sourcemaps'));return options.raw?new Response(options.raw):Response.json({success:true,result});
 }});assert.equal(deploymentReads,2);return {value,calls};};
 assert.equal((await read(baseline)).value.workerBundleSha256,expected.workerBundleSha256);
 const cases=[
  {...baseline,id:'22222222-2222-4222-8222-222222222222'},
  {...baseline,modules:undefined},
  {...baseline,modules:[]},
  {...baseline,main_module:'absent.js'},
  {...baseline,modules:[module('worker.js',body),module('worker.js',body)]},
  {...baseline,modules:[module('worker.js',body),module('WORKER.JS',body)]},
  {...baseline,modules:[module('../worker.js',body)]},
  {...baseline,modules:[module('a//worker.js',body)]},
  {...baseline,modules:[{name:'worker.js',content_base64:'YQ'}]},
  {...baseline,modules:[{name:'worker.js',content_base64:'YQ==\n'}]},
  {...baseline,modules:[{name:'worker.js',content_base64:'!!!!'}]},
  {...baseline,modules:[{name:'worker.js',content_base64:''}]},
  {...baseline,modules:[module('worker.js',body+'//latest')]},
  {...baseline,modules:[module('worker.js',body)]},
  {...baseline,modules:[module('worker.js',body),module('worker.js.map',map+' ')]},
  {...baseline,modules:Array.from({length:129},(_,i)=>module('module'+i+'.js',body))},
  {...baseline,modules:[module('worker.js','x'.repeat(4*1024*1024)),module('worker.js.map','x')]},
 ];
 for(const value of cases)await assert.rejects(()=>read(value));
 await assert.rejects(()=>read(null,{raw:'export default {fetch(){return new Response("latest")}}'}));
});

test('finite remote closure enforces counts, per-file/total caps, deadline and exact bytes',async()=>{
 const rows=[row('auth/callback.html','callback'),row('assets/identity.js','owned')];let active=0,max=0;
 const r=await readProductionInventory(rows,{fetchImpl:async u=>{active++;max=Math.max(max,active);await new Promise(resolve=>setTimeout(resolve,2));active--;return new Response(u.endsWith('callback.html')?'callback':'owned');}});assert.equal(r.fullInventoryBytesObserved,false);assert.equal(r.fullRemoteAuthClosureObserved,true);assert.ok(max<=8);
 await assert.rejects(()=>readProductionInventory(Array.from({length:129},(_,i)=>row('assets/'+i+'.js','x'))));
 await assert.rejects(()=>readProductionInventory([{...rows[0],bytes:4*1024*1024+1}]));await assert.rejects(()=>readProductionInventory(rows,{deadlineEpochMs:Date.now()-1}));
 await assert.rejects(()=>readProductionInventory(rows,{fetchImpl:async()=>new Response('different')}));
});
test('public-domain read is reported as refused only when every read failed and every finished answer was 403',async()=>{
 const rows=[row('api/a.json','a'),row('api/b.json','b'),row('api/c.json','c')],good=u=>new Response(u.slice(-6,-5)),refusal=()=>new Response('blocked',{status:403}),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const files=t=>readProductionInventory(rows,{fetchImpl:t}),page=async t=>{const r=await t('https://vaultsparkstudios.com/studio/',{});if(!r.ok)throw Error('route-http');await r.text();};
 assert.deepEqual([...PUBLIC_DOMAIN_READS],['verified','refused-http-403']);
 assert.equal(await readPublicDomainOrRefusal(async u=>good(u),[files,page]),'verified');
 let asked=0;assert.equal(await readPublicDomainOrRefusal(async()=>{asked++;return refusal();},[files,page]),'refused-http-403');assert.equal(asked,4);
 // The first answer is a 403 while the others are still unanswered; what they turn out to be decides the result.
 const late=answer=>async u=>{if(u.endsWith('a.json'))return refusal();await wait(15);return answer(u);};let finished=0;
 await assert.rejects(()=>readPublicDomainOrRefusal(late(u=>{finished++;return new Response('z');}),[files,page]),/readback-http/);assert.ok(finished>=2);
 await assert.rejects(()=>readPublicDomainOrRefusal(late(()=>new Response('down',{status:503})),[files,page]),/readback-http/);
 await assert.rejects(()=>readPublicDomainOrRefusal(late(()=>{throw Error('socket');}),[files,page]),/readback-http/);
 assert.equal(await readPublicDomainOrRefusal(late(()=>refusal()),[files,page]),'refused-http-403');
 // Files readable but pages refused, or the other way round, is not a refusal of the runner: the step stops.
 await assert.rejects(()=>readPublicDomainOrRefusal(async u=>u.endsWith('.json')?good(u):refusal(),[files,page]),/route-http/);
 await assert.rejects(()=>readPublicDomainOrRefusal(async u=>u.endsWith('.json')?refusal():new Response('page'),[files,page]),/readback-http/);
 await assert.rejects(()=>readPublicDomainOrRefusal(async()=>new Response('z'),[files,page]),/served-byte-mismatch/);
 // A read that fails before asking anything, and a request for any other origin, are never a refusal.
 await assert.rejects(()=>readPublicDomainOrRefusal(async()=>refusal(),[files,async()=>{throw Error('before-any-request');}]),/readback-http/);
 await assert.rejects(()=>readPublicDomainOrRefusal(async()=>refusal(),[t=>t('https://11223344.vaultsparkstudios-website.pages.dev/api/a.json',{})]),/public-domain-origin/);
 await assert.rejects(()=>readPublicDomainOrRefusal(async()=>refusal(),[files,async t=>{await t('https://vaultsparkstudios.com/studio/',{});try{await t('https://vaultsparkstudios.com.example.org/',{});}catch{}throw Error('page');}]),/public-domain-origin/);
 await assert.rejects(()=>readPublicDomainOrRefusal(async()=>refusal(),[]),/public-domain-reads/);
 // The exact-byte read of the Pages deployment is outside the helper and fails on the same answer.
 await assert.rejects(()=>readProductionInventory(rows,{immutableOrigin:'https://11223344.vaultsparkstudios-website.pages.dev',fetchImpl:async()=>refusal()}),/readback-http/);
 const source=fs.readFileSync(new URL('../scripts/lib/production-postflight.mjs',import.meta.url),'utf8'),final=source.slice(source.indexOf('export async function verifyMetadataFinalization('),source.indexOf('const finalizations=new WeakMap()'));
 assert.ok(final.includes('{fetchImpl,immutableOrigin:pagesBefore.pagesDeploymentUrl,budget});const publicDomainRead=await readPublicDomainOrRefusal(fetchImpl,[tracked=>readProductionInventory('));assert.equal(final.split('fetchImpl:tracked').length-1,2);
 assert.ok(final.includes('publicDomainRead,publicDomainReadbackVerified:publicDomainRead==='+String.fromCharCode(39)+'verified'+String.fromCharCode(39)+','));
});
test('Pages deployment readback asks for clean addresses, compares exact bytes and still refuses redirects',async()=>{
 // A Pages deployment answers a raw .html path with a 308; fetch with redirect:'error' rejects it.
 const origin='https://0123abcd.vaultsparkstudios-website.pages.dev',served={'/':'home','/login':'login','/auth/callback':'callback','/vault-member/':'member','/assets/identity.js':'owned'};
 const rows=[row('index.html','home'),row('login.html','login'),row('auth/callback.html','callback'),row('vault-member/index.html','member'),row('assets/identity.js','owned')],seen=[];
 const pagesLike=async(u,init)=>{seen.push(u);assert.equal(init.redirect,'error');const p=new URL(u).pathname;if(p.endsWith('.html'))throw new TypeError('redirect refused');return new Response(served[p]??'not found',{status:served[p]?200:404});};
 const r=await readProductionInventory(rows,{fetchImpl:pagesLike,immutableOrigin:origin});
 assert.equal(r.rawByteAuthority,'raw-immutable-pages-deployment-origin');assert.equal(r.rows.length,5);
 assert.deepEqual([...seen].sort(),Object.keys(served).map(p=>origin+p).sort());
 // Different bytes at the clean address still fail, and so does a redirect from it.
 await assert.rejects(()=>readProductionInventory([row('login.html','other')],{fetchImpl:pagesLike,immutableOrigin:origin}),/served-byte-mismatch/);
 await assert.rejects(()=>readProductionInventory([row('login.html','login')],{fetchImpl:async()=>new Response(null,{status:308,headers:{location:'/elsewhere'}}),immutableOrigin:origin}),/readback-http/);
 // Two rows that would be read from one address are refused before any request.
 let asked=0;await assert.rejects(()=>readProductionInventory([row('foo.html','a'),row('foo','a')],{fetchImpl:async()=>{asked++;return new Response('a');},immutableOrigin:origin}),/readback-address-collision/);assert.equal(asked,0);
 // The custom domain is read with the file path exactly as written, HTML included.
 const custom=[];await readProductionInventory([row('login.html','login'),row('api/release-proof.json','{}')],{fetchImpl:async u=>{custom.push(u);return new Response(u.endsWith('.html')?'login':'{}');}});assert.deepEqual(custom.sort(),['https://vaultsparkstudios.com/api/release-proof.json','https://vaultsparkstudios.com/login.html']);
 for(const [file,route]of [['index.html',''],['news/index.html','news/'],['auth/callback.html','auth/callback'],['assets/identity.js','assets/identity.js'],['api/build-sha.json','api/build-sha.json']])assert.equal(pagesServedPath(file),route);
});
test('reviewed auth closure includes real transitive code but cuts cache/manifest-only cosmetic strings',()=>{
 const files=new Map(AUTH_INPUT_ROOTS.map(f=>[f,Buffer.from(f.endsWith('.json')?'{}':'')]));
 files.set('assets/shell-manifest.json',Buffer.from(JSON.stringify({assets:{cosmetic:{path:'assets/cosmetic.js'}}})));files.set('sw.js',Buffer.from("const CACHE=['/assets/cosmetic.js'];"));files.set('assets/cosmetic.js',Buffer.from('cosmetic'));
 files.set('login.html',Buffer.from('<script src="/assets/auth-main.js"></script><link rel="stylesheet" href="/assets/auth.css">'));
 files.set('assets/auth-main.js',Buffer.from("import './auth-child.js';"));files.set('assets/auth-child.js',Buffer.from("export const own=true;"));files.set('assets/auth.css',Buffer.from('@import "./auth-child.css";'));files.set('assets/auth-child.css',Buffer.from('body{}'));
 const rows=deriveAuthInputClosure(files),selected=new Set(rows.map(x=>x.file));for(const f of ['assets/auth-main.js','assets/auth-child.js','assets/auth.css','assets/auth-child.css','sw.js','assets/shell-manifest.json'])assert.ok(selected.has(f));assert.equal(selected.has('assets/cosmetic.js'),false);assert.equal(authInputCutClassification(files,rows).filter(x=>x.path==='assets/cosmetic.js').length,2);
 const missing=new Map(files);missing.delete('auth/callback.html');assert.throws(()=>deriveAuthInputClosure(missing));const missingImport=new Map(files);missingImport.delete('assets/auth-child.js');assert.throws(()=>deriveAuthInputClosure(missingImport));
});
function accountLoaderFixture(){
 const files=new Map(AUTH_INPUT_ROOTS.map(f=>[f,Buffer.from(f.endsWith('.json')?'{}':'')]));
 files.set('investor-portal/admin/index.html',Buffer.from('<script src="/assets/account-chip-loader.shell-aaaaaaaaaa.js"></script><script src="/assets/supabase-client.shell-bbbbbbbbbb.js"></script>'));
 files.set('assets/account-chip-loader.shell-aaaaaaaaaa.js',Buffer.from("var SRC = '/assets/account-chip.shell-cccccccccc.js'; var s = document.createElement('script'); s.src = SRC; s.setAttribute('data-vs-account-chip', '1'); document.head.appendChild(s);"));
 files.set('assets/account-chip.shell-cccccccccc.js',Buffer.from("import './chip-child.js';"));files.set('assets/chip-child.js',Buffer.from('window.chipChild=true;'));
 files.set('assets/supabase-client.shell-bbbbbbbbbb.js',Buffer.from("import './supabase-child.js';"));files.set('assets/supabase-child.js',Buffer.from('window.sdkChild=true;'));
 return files;
}
test('literal account loader follows hashed renderer and complete hashed Supabase child closure',()=>{
 const files=accountLoaderFixture(),selected=new Set(deriveAuthInputClosure(files).map(r=>r.file));
 for(const file of ['investor-portal/admin/index.html','assets/account-chip-loader.shell-aaaaaaaaaa.js','assets/account-chip.shell-cccccccccc.js','assets/chip-child.js','assets/supabase-client.shell-bbbbbbbbbb.js','assets/supabase-child.js'])assert.ok(selected.has(file),file);
 for(const file of ['assets/account-chip.shell-cccccccccc.js','assets/chip-child.js','assets/supabase-client.shell-bbbbbbbbbb.js','assets/supabase-child.js']){const missing=new Map(files);missing.delete(file);assert.throws(()=>deriveAuthInputClosure(missing),/auth-dependency-path/);}
 const raw=accountLoaderFixture();raw.set('investor-portal/admin/index.html',Buffer.from('<script src="/assets/account-chip-loader.js"></script>'));raw.set('assets/account-chip-loader.js',Buffer.from("var SRC = '/assets/account-chip.js'; var s = document.createElement('script'); s.src = SRC;"));raw.set('assets/account-chip.js',Buffer.from('window.rawChip=true;'));assert.ok(deriveAuthInputClosure(raw).some(r=>r.file==='assets/account-chip.js'));
});
test('literal account loader refuses arbitrary or unresolved targets and additional dynamic edges',()=>{
 const f='assets/account-chip-loader.shell-aaaaaaaaaa.js',base=accountLoaderFixture().get(f).toString();
 const mutations=[s=>s.replace("'/assets/account-chip.shell-cccccccccc.js'",'window.untrusted'),s=>s.replace("'/assets/account-chip.shell-cccccccccc.js'","'/assets/account-chip.shell-cccccccccc.js'+suffix"),s=>s.replace('s.src = SRC;','SRC += suffix; s.src = SRC;'),s=>s.replace('s.src = SRC;','s.src = choose(SRC);'),s=>s.replace('s.src = SRC;','s.src = unknown;'),s=>s.replace('s.src = SRC;',"s.src = SRC; s.setAttribute('src', unknown);"),s=>s.replace('s.src = SRC;',"s.src = SRC; s[prop] = unknown;"),s=>s.replace('s.src = SRC;','s.src = SRC; other.src = unknown;'),s=>s+"document.createElement('script');",s=>s.replace('/assets/account-chip.shell-cccccccccc.js','/assets/another.js'),s=>s.replace('/assets/account-chip.shell-cccccccccc.js','/assets/../private.js')];
 mutations.push(s=>s.replace("var SRC = '/assets/account-chip.shell-cccccccccc.js';",'var decoy = "var SRC = /assets/account-chip.shell-cccccccccc.js;";'),s=>s.replace("var SRC = '/assets/account-chip.shell-cccccccccc.js';",'/* var SRC = /assets/account-chip.shell-cccccccccc.js; */'),s=>s+"eval(window.untrusted);",s=>s.replace("'/assets/account-chip.shell-cccccccccc.js'",'`/assets/account-chip.${hash}.js`'));
 for(const mutate of mutations){const files=accountLoaderFixture();files.set(f,Buffer.from(mutate(base)));assert.throws(()=>deriveAuthInputClosure(files),/account-chip-loader|auth-dependency-path/);}
 const unknown=accountLoaderFixture();unknown.set('investor-portal/admin/index.html',Buffer.from('<script src="/assets/arbitrary-loader.js"></script>'));unknown.set('assets/arbitrary-loader.js',Buffer.from(base));assert.throws(()=>deriveAuthInputClosure(unknown),/unreviewed-dynamic-auth-loader/);
 const child=accountLoaderFixture();child.set('assets/chip-child.js',Buffer.from('import(window.untrusted);'));assert.throws(()=>deriveAuthInputClosure(child),/unresolved-auth-dynamic-import/);
});
test('actual b0fb raw Git auth report includes admin, source-owned hashed chip renderer and hashed Supabase client',async()=>{
 const G='b0fb31c53e1abdce056977e871a07763efd18243',report=await productionAuthInputReport(fileURLToPath(new URL('..',import.meta.url)),G),rows=new Map(report.rows.map(r=>[r.file,r]));
 assert.equal(report.sourceCommit,G);assert.ok(rows.has('investor-portal/admin/index.html'));assert.equal(rows.get('assets/account-chip-loader.shell-05345bd593.js')?.sha256,'05345bd5937f630f225eb599c7c6dd1872879f30ae30145710eb4bba17284487');assert.equal(rows.get('assets/account-chip.shell-c101ceb9d1.js')?.sha256,'c101ceb9d115aab4ed27009f8ee518bd97b3cf4288faf9e260bd90e12204c0d8');assert.equal(rows.get('assets/supabase-client.shell-bd7ccf3b3d.js')?.sha256,'bd7ccf3b3d02bdb1c3edf4b1ce6d854d4739cfbf4e7eb93ef7f00a22ae6171e1');
});

test('Pages association requires exact own project production deployment source and URL',async()=>{
 const d={id:V,url:deployment.pagesDeploymentUrl,environment:'production',deployment_trigger:{metadata:{branch:'main',commit_hash:G}},latest_stage:{status:'success'}};
 const fetchImpl=async()=>Response.json({success:true,result:{name:'vaultsparkstudios-website',production_branch:'main',canonical_deployment:d}});
 assert.equal((await readProductionPages(G,{fetchImpl,getSecret:async()=> 'fixture'})).pagesDeploymentId,V);
 for(const bad of [{...d,url:'https://evil.example.com'},{...d,environment:'preview'},{...d,latest_stage:{status:'building'}},{...d,deployment_trigger:{metadata:{branch:'main',commit_hash:'e'.repeat(40)}}}])await assert.rejects(()=>readProductionPages(G,{fetchImpl:async()=>Response.json({success:true,result:{name:'vaultsparkstudios-website',production_branch:'main',canonical_deployment:bad}}),getSecret:async()=> 'fixture'}));
});
test('production factory refuses injected Page/outcome and unbranded context before any execution',async()=>{
 await assert.rejects(()=>runProductionPostflight({context:{},Page:{},passed:true}));await assert.rejects(()=>runProductionPostflight({context:{}}));
});
test('production positive requires approved allow, owned member row, all five legs and logout',()=>{
 const id='offline-own-user',token=['fixture',Buffer.from(JSON.stringify({sub:id})).toString('base64url'),'fixture'].join('.');
 const obs={me:{ok:true,identity:{provider:'obelisk',sub:'offline-sub',supabaseUserId:id}},session:{ok:true,supabase:{access_token:token,user:{id}}},memberProbe:{status:200,ownedRowObserved:true},investorProbe:{expectedAllow:true,observedAllow:true},logout:{ok:true,providerLogout:{attempted:true,failed:[],revoked:['refresh_token']}},meAfterLogout:{ok:true,identity:null}};
 assert.equal(deriveProductionJourney(obs).roleMatrix.investor,'passed');
 const denied=structuredClone(obs);denied.investorProbe={expectedAllow:false,observedAllow:false};assert.equal(deriveJourney(denied).roleMatrix.investor,'passed');assert.throws(()=>deriveProductionJourney(denied));
 for(const mutate of [x=>x.memberProbe.ownedRowObserved=false,x=>x.meAfterLogout.ok=false,x=>x.investorProbe.expectedAllow=null,x=>x.logout.providerLogout.failed=['failure'],x=>x.session.supabase.user.id='another']){const bad=structuredClone(obs);mutate(bad);assert.throws(()=>deriveProductionJourney(bad));}
});
test('actual runLive body closes its owned browser on a stalled Page at absolute deadline',async()=>{
 const source=fs.readFileSync(new URL('../scripts/verify-provider-journey.mjs',import.meta.url),'utf8'),body=source.slice(source.indexOf('async function runLive('),source.indexOf('\nconst productionExecutions='));
 assert.ok(body.includes("await import('@playwright/test')"));let connected=true,closed=0;
 const page={goto:async()=>{},bringToFront:async()=>{},isClosed:()=>false,evaluate:()=>new Promise(()=>{})};
 const browser={isConnected:()=>connected,close:async()=>{connected=false;closed++;},newContext:async()=>({newPage:async()=>page})};
 const fixture={chromium:{launch:async options=>{assert.equal(options.executablePath,'fixture-pinned-exe');return browser;}}},quiet={log(){}},fakeProcess={stdout:{write(){}},env:{}};
 const factory=new Function('fixture','console','process','SIGNIN_TIMEOUT_MS','POLL_MS',body.replace("await import('@playwright/test')",'fixture')+';return runLive;');
 const run=factory(fixture,quiet,fakeProcess,600000,2500),started=Date.now();await assert.rejects(()=>run({origin:'https://vaultsparkstudios.com',waitMs:1000,postflight:{deadline:Date.now()+25,runtime:{playwright:fixture,browserPin:{executablePath:'fixture-pinned-exe'}}}}));assert.ok(Date.now()-started<500);assert.equal(connected,false);assert.ok(closed>=1);
});
test('postflight truth REST carries deadline abort and refuses oversized JSON',async()=>{
 const getSecret=async name=>({WEBSITE_SUPABASE_URL,WEBSITE_SUPABASE_SERVICE_ROLE_KEY:'sb_secret_offline_owned_fixture'}[name]||null),keepAlive=setTimeout(()=>{},500);let signal;
 try{await assert.rejects(()=>expectedInvestorAllow('fixture',{getSecret,deadlineEpochMs:Date.now()+20,fetchImpl:async(_u,o)=>{signal=o.signal;return new Promise((_resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('fixture timeout')),{once:true}));}}));assert.ok(signal.aborted);
 await assert.rejects(()=>expectedInvestorAllow('fixture',{getSecret,deadlineEpochMs:Date.now()+1000,fetchImpl:async()=>new Response(' '.repeat(9000))}));
 }finally{clearTimeout(keepAlive);}
});
test('shared readback budget survives manual pause without resetting requests or bytes',async()=>{
 const budget=authReadbackBudget(Date.now()+1000);await readProductionInventory([row('assets/one.js','one')],{budget,fetchImpl:async()=>new Response('one')});pauseAuthReadbackBudget(budget);const r=budget.requests,b=budget.bytes;await new Promise(resolve=>setTimeout(resolve,2));resumeAuthReadbackBudget(budget);assert.equal(budget.requests,r);assert.equal(budget.bytes,b);
 await readProductionInventory([row('assets/two.js','two')],{budget,fetchImpl:async()=>new Response('two')});assert.equal(budget.requests,2);assert.equal(budget.bytes,6);
 budget.bytes=33554431;let calls=0;await assert.rejects(()=>readProductionInventory([row('assets/large.js','xx')],{budget,fetchImpl:async()=>{calls++;return new Response('xx');}}));assert.equal(calls,0);
});
test('preflight projection preserves exact eighteen current checks and actual eleven-step association',()=>{
 const now=new Date().toISOString(),p={schemaVersion:1,sourceCommit:G,sourceTreeSha:'c'.repeat(40),workflowRunId:42,workflowRunAttempt:1,releaseProofSha256:H,releaseProofGeneratedAt:now,ceremonySha256:H,ceremonyGeneratedAt:now,installationPayloadSha256:H,observationPayloadSha256:H,passedSteps:11,checks:Object.fromEntries(PREFLIGHT_CHECKS.map(k=>[k,true])),blockers:[],productionNativePending:true,fullReleaseAccepted:false};
 assert.equal(validateProductionPreflight(p,G,42,1),p);
 for(const mutate of [x=>delete x.checks.stagingCandidateReady,x=>x.checks.stagingCandidateReady=false,x=>x.passedSteps=10,x=>x.sourceCommit='e'.repeat(40),x=>x.workflowRunAttempt=2,x=>x.fullReleaseAccepted=true,x=>x.checks.callerPassed=true]){const v=structuredClone(p);mutate(v);assert.throws(()=>validateProductionPreflight(v,G,42,1));}
 const held=structuredClone(p);held.checks.identityMigrationVerified=false;held.blockers=['identityMigrationVerified'];assert.equal(validateProductionPreflight(held,G,42,1),held);
});


// Source/build view regression namespace 1; synthetic local fixtures only, never native/provider acceptance.
{
const os=await import('node:os');
const {default:test}=await import("node:test");const {default:assert}=await import("node:assert/strict");const {default:fs}=await import("node:fs");const {default:path}=await import("node:path");const {default:crypto}=await import("node:crypto");const {spawnSync}=await import("../scripts/lib/safe-spawn.mjs");
const {verifyFrozenSource,validateCompiledCandidate,verifierSourceClosure,canonical,deriveStagedBuildView,assertProductionManifestBytes}=await import("../scripts/lib/isolated-staging-evidence.mjs");const {buildFromRepo,CORE_PATHS,OBSERVED_PATHS,shellPaths}=await import("../scripts/build-candidate-artifact-manifest.mjs");const {productionInputRows,productionInputFingerprint,PRODUCTION_INPUT_PRODUCERS}=await import("../scripts/lib/production-input-inventory.mjs");const {buildShaPayload}=await import("../scripts/generate-build-sha.mjs");
const repositoryRoot=path.resolve(import.meta.dirname,'..'),base=fs.mkdtempSync(path.join(os.tmpdir(),'vs-source-build-core-')),root=path.join(base,'fixture');fs.mkdirSync(root,{recursive:true});const copy=f=>{fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});fs.copyFileSync(path.join(repositoryRoot,f),path.join(root,f),fs.constants.COPYFILE_EXCL);};
const rows=verifierSourceClosure(f=>fs.readFileSync(path.join(repositoryRoot,f)));for(const f of new Set([...rows.map(x=>x.file),...CORE_PATHS,...OBSERVED_PATHS,...shellPaths()]))copy(f);
const supplemental=new Set();function addProducer(f){if(supplemental.has(f))return;supplemental.add(f);const src=path.join(repositoryRoot,f),raw=fs.readFileSync(src);if(!fs.existsSync(path.join(root,f))){fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});fs.writeFileSync(path.join(root,f),raw,{flag:'wx'});}for(const m of raw.toString().matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g))addProducer(path.posix.normalize(path.posix.join(path.posix.dirname(f),m[1])));}for(const f of [...PRODUCTION_INPUT_PRODUCERS,'package-lock.json'])addProducer(f);

const git=a=>{const r=spawnSync('git',a,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:16777216});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};git(['init','--quiet']);git(['config','core.autocrlf','false']);git(['config','core.hooksPath',path.join(root,'.unused-hooks')]);git(['config','user.name','Offline Fixture']);git(['config','user.email','fixture@example.invalid']);git(['add','.']);git(['commit','--quiet','-m','Offline source fixture']);const G=git(['rev-parse','HEAD']);const marker=path.join(root,'api/candidate-artifact-manifest.json'),stamp=path.join(root,'api/build-sha.json');const old=fs.readFileSync(marker);fs.writeFileSync(stamp,JSON.stringify(buildShaPayload(G,new Date('2026-11-24T01:00:00.000Z')),null,2));fs.writeFileSync(marker,JSON.stringify(buildFromRepo(root),null,2)+'\n');const current=fs.readFileSync(marker),stampCurrent=fs.readFileSync(stamp),options={candidateArtifact:'compiled-build'},hash=b=>crypto.createHash('sha256').update(b).digest('hex');const mutate=(f,b,fn)=>{const p=path.join(root,f),prior=fs.readFileSync(p);try{fs.writeFileSync(p,b);fn();}finally{fs.writeFileSync(p,prior);}};
test('exact canonical generated compiled view validates, while historical raw metadata differs',()=>{assert.equal(validateCompiledCandidate(root,G),true);assert.notEqual(hash(current),hash(old));});
test('manifest JSON tamper is refused, including added fields',()=>{const m=JSON.parse(current);m.unreviewed=true;mutate('api/candidate-artifact-manifest.json',JSON.stringify(m,null,2)+'\n',()=>assert.throws(()=>validateCompiledCandidate(root,G),/compiled-candidate-bytes/));});
test('source identity mismatch is refused',()=>{const m=JSON.parse(current);m.candidateSha='a'.repeat(40);mutate('api/candidate-artifact-manifest.json',JSON.stringify(m,null,2)+'\n',()=>assert.throws(()=>validateCompiledCandidate(root,G),/compiled-candidate-source/));});
test('source input edit without regenerated manifest is refused',()=>{const p='assets/proof-card.js';mutate(p,Buffer.concat([fs.readFileSync(path.join(root,p)),Buffer.from('\n/* mutation */')]),()=>assert.throws(()=>validateCompiledCandidate(root,G),/compiled-candidate-bytes/));});
test('full-build stamp owning shape is exact; foreign fields and forged dates fail',()=>{for(const change of [{workflowRunId:1},{sha:'a'.repeat(40)},{generatedAt:'2026-01-01'},{builtAt:'invalid'},{builtAt:'2999-01-01T00:00:00.000Z'}]){const v={...JSON.parse(stampCurrent),...change};mutate('api/build-sha.json',JSON.stringify(v,null,2),()=>assert.throws(()=>validateCompiledCandidate(root,G),/compiled-build-(identity|time)/));}});
test('trailing-byte mutation is refused',()=>mutate('api/candidate-artifact-manifest.json',Buffer.concat([current,Buffer.from(' ')]),()=>assert.throws(()=>validateCompiledCandidate(root,G),/compiled-candidate-bytes/)));
test('missing input fails closed',()=>{const p=path.join(root,'assets/proof-card.js'),tmp=p+'.held';fs.renameSync(p,tmp);try{assert.throws(()=>validateCompiledCandidate(root,G));}finally{fs.renameSync(tmp,p);}});
test('unknown options cannot create a generic bypass',()=>{for(const v of [{skip:true},{candidateArtifact:'anything'},{candidateArtifact:'compiled-build',skip:true}])assert.throws(()=>verifyFrozenSource(root,G,v),/source-artifact/);});
test('actual Git compiled view retains raw source closure/tree/hash',()=>{const got=verifyFrozenSource(root,G,options);assert.equal(got.sourceCommit,G);assert.equal(got.sourceTreeSha,git(['rev-parse',G+'^{tree}']));assert.equal(got.verifierContractSha256,hash(canonical(rows)));assert.notEqual(got.verifierContractSha256,hash(current));fs.writeFileSync(path.join(base,'ACTUAL_SEALED_GIT_RESULT.json'),JSON.stringify({got,closureCount:rows.length,compiledHash:hash(current),historicalRawHash:hash(old),rawHashAuthority:true},null,2)+'\n',{flag:'wx'});});
test('raw default still accepts only raw marker, never compiled view implicitly',()=>{assert.throws(()=>verifyFrozenSource(root,G),/later-verifier-source/);fs.writeFileSync(marker,old);try{assert.equal(verifyFrozenSource(root,G).sourceCommit,G);assert.throws(()=>validateCompiledCandidate(root,G));}finally{fs.writeFileSync(marker,current);}});
test('actual code and builder mutations fail source verification even with unchanged compiled artifact',()=>{for(const p of ['scripts/lib/isolated-staging-contract.mjs','scripts/build-candidate-artifact-manifest.mjs'])mutate(p,Buffer.concat([fs.readFileSync(path.join(root,p)),Buffer.from('\n// changed code\n')]),()=>assert.throws(()=>verifyFrozenSource(root,G,options),/later-verifier-source/));});
test('foreign source SHA and missing Git history are refused',()=>{assert.throws(()=>verifyFrozenSource(root,'a'.repeat(40),options),/source-ref-mismatch/);const gitdir=path.join(root,'.git'),held=path.join(root,'.git.held');fs.renameSync(gitdir,held);try{assert.throws(()=>verifyFrozenSource(root,G,options),/source-ref-mismatch|git-source-read/);}finally{fs.renameSync(held,gitdir);}});

const originalStamp=Buffer.from(JSON.stringify(buildShaPayload(G,new Date('2026-11-23T23:59:59.123Z')),null,2)),originalManifest=Buffer.from(JSON.stringify(buildFromRepo(root,originalStamp),null,2)+'\n');
const receipt={productionSource:{commitSha:G,treeSha:git(['rev-parse',G+'^{tree}']),rawManifestSha256:hash(originalManifest),artifactRoot:JSON.parse(originalManifest).root,leafCount:JSON.parse(originalManifest).leafCount,fingerprint:productionInputFingerprint(productionInputRows(root,{candidateManifest:originalManifest,buildStamp:originalStamp}))},copiedHistoricalBuildStamp:{commitSha:G,rawSha256:hash(originalStamp),currentSourceIdentity:false}};
test('signed original stamp reproduces exact prior-day artifact without mutating current build or proof',()=>{const before=[hash(fs.readFileSync(marker)),hash(fs.readFileSync(stamp))],view=deriveStagedBuildView(root,G,receipt,originalStamp);assert.deepEqual(view.manifest,originalManifest);assert.deepEqual(view.stamp,originalStamp);assert.deepEqual([hash(fs.readFileSync(marker)),hash(fs.readFileSync(stamp))],before);assertProductionManifestBytes(view.manifest,receipt.productionSource);assert.throws(()=>assertProductionManifestBytes(current,receipt.productionSource),/production-raw-manifest-bytes/);});
test('edited HTML plus regenerated canonical manifest still fails signed original artifact association',()=>{mutate('index.html',Buffer.concat([fs.readFileSync(path.join(root,'index.html')),Buffer.from('\n<!-- changed -->')]),()=>{const changed=Buffer.from(JSON.stringify(buildFromRepo(root),null,2)+'\n');mutate('api/candidate-artifact-manifest.json',changed,()=>{assert.equal(validateCompiledCandidate(root,G),true);assert.throws(()=>assertProductionManifestBytes(changed,receipt.productionSource),/production-raw-manifest-bytes/);assert.throws(()=>deriveStagedBuildView(root,G,receipt,originalStamp),/staged-build-exact-artifact/);});});});
test('unbound stamp, foreign source, wrong raw hash/root/leaf count cannot become restored authority',()=>{assert.throws(()=>deriveStagedBuildView(root,G,receipt,stampCurrent),/staged-build-stamp-bytes/);for(const p of [{rawManifestSha256:'a'.repeat(64)},{artifactRoot:'a'.repeat(64)},{leafCount:1},{commitSha:'a'.repeat(40)}])assert.throws(()=>deriveStagedBuildView(root,G,{...receipt,productionSource:{...receipt.productionSource,...p}},originalStamp),/staged-build/);});

}

// Source/build view regression namespace 2; synthetic local fixtures only, never native/provider acceptance.
{
const os=await import('node:os');
const {default:test}=await import("node:test");const {default:assert}=await import("node:assert/strict");const {default:fs}=await import("node:fs");const {default:path}=await import("node:path");const {default:crypto}=await import("node:crypto");const {fileURLToPath}=await import("node:url");const {spawnSync}=await import("../scripts/lib/safe-spawn.mjs");const {isServed}=await import("../scripts/lib/served-surface.mjs");const {productionInputRows,productionInputFingerprint,PRODUCTION_INPUT_PRODUCERS}=await import("../scripts/lib/production-input-inventory.mjs");const {copyCompiledPublicBuild}=await import("../scripts/package-compiled-production.mjs");const {CORE_PATHS,OBSERVED_PATHS,shellPaths,buildFromRepo}=await import("../scripts/build-candidate-artifact-manifest.mjs");const {buildShaPayload}=await import("../scripts/generate-build-sha.mjs");const {deriveStagedBuildView,assertProductionManifestBytes}=await import("../scripts/lib/isolated-staging-evidence.mjs");
const repositoryRoot=path.resolve(import.meta.dirname,'..'),base=fs.mkdtempSync(path.join(os.tmpdir(),'vs-source-build-input-')),root=path.join(base,'fixture'),hash=x=>crypto.createHash('sha256').update(x).digest('hex');fs.mkdirSync(root,{recursive:true});const copied=new Set();function copy(f){if(copied.has(f))return;copied.add(f);const source=path.join(repositoryRoot,f),raw=fs.readFileSync(source);fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});fs.writeFileSync(path.join(root,f),raw,{flag:'wx'});if(/\.(?:mjs|js|cjs)$/.test(f)&&/^(scripts|config)\//.test(f))for(const m of raw.toString().matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g))copy(path.posix.normalize(path.posix.join(path.posix.dirname(f),m[1])));}
for(const f of [...CORE_PATHS,...OBSERVED_PATHS,...shellPaths(),'api/candidate-artifact-manifest.json','config/served-surface.json','cloudflare/wrangler.toml','package.json','package-lock.json',...PRODUCTION_INPUT_PRODUCERS])copy(f);
const run=(command,args)=>{const r=spawnSync(command,args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:33554432,timeout:120000});assert.equal(r.status,0,r.stderr);return r.stdout;},git=a=>run('git',a).trim();git(['init','--quiet']);git(['config','core.autocrlf','false']);git(['config','core.hooksPath',path.join(root,'.unused-hooks')]);git(['config','user.name','Offline Fixture']);git(['config','user.email','fixture@example.invalid']);git(['add','.']);git(['commit','--quiet','-m','Offline input fixture']);const G=git(['rev-parse','HEAD']);const stamp=Buffer.from(JSON.stringify(buildShaPayload(G,new Date('2026-11-24T01:00:00.000Z')),null,2));fs.writeFileSync(path.join(root,'api/build-sha.json'),stamp);const marker=()=>Buffer.from(JSON.stringify(buildFromRepo(root),null,2)+'\n');fs.writeFileSync(path.join(root,'api/candidate-artifact-manifest.json'),marker());

const source=()=>({rawManifestSha256:hash(fs.readFileSync(path.join(root,'api/candidate-artifact-manifest.json'))),fingerprint:productionInputFingerprint(productionInputRows(root))});const edit=(f,b,fn)=>{const p=path.join(root,f),old=fs.readFileSync(p);try{fs.writeFileSync(p,b);return fn();}finally{fs.writeFileSync(p,old);}};
test('heldout view overrides only exact candidate/stamp bytes; other source inventory remains real',()=>{const view={candidateManifest:Buffer.from('heldout'),buildStamp:Buffer.from('stamp')},rows=productionInputRows(root,view);assert.equal(rows.find(x=>x.file==='api/candidate-artifact-manifest.json').sha256,hash(view.candidateManifest));assert.equal(rows.find(x=>x.file==='api/build-sha.json').sha256,hash(view.buildStamp));assert.throws(()=>productionInputRows(root,{other:Buffer.from('x')}),/production-input-view/);assert.throws(()=>productionInputRows(root,{buildStamp:'x'}),/production-input-view/);});
test('exact public copy contains current generated Git-ignored shell bytes and excludes private files',()=>{const f='assets/fixture.shell-abcdef1234.js';fs.writeFileSync(path.join(root,'.git/info/exclude'),'assets/fixture.shell-*.js\n');fs.writeFileSync(path.join(root,f),'/* admitted generated bytes */');fs.mkdirSync(path.join(root,'context'));fs.writeFileSync(path.join(root,'context/private.txt'),'private');edit('assets/shell-manifest.json',JSON.stringify({assets:{fixture:{path:f}}}),()=>{fs.writeFileSync(path.join(root,'api/candidate-artifact-manifest.json'),marker());const s=source(),dist=path.join(base,'dist-v5-positive');const r=copyCompiledPublicBuild(root,dist,s);assert.deepEqual(fs.readFileSync(path.join(dist,f)),fs.readFileSync(path.join(root,f)));assert.equal(fs.existsSync(path.join(dist,'context/private.txt')),false);assert.equal(fs.existsSync(path.join(dist,'.git')),false);assert.equal(r.candidateManifestSha256,s.rawManifestSha256);});fs.writeFileSync(path.join(root,'api/candidate-artifact-manifest.json'),marker());});
test('unbound extra served files and config/Worker changes are refused by full input association',()=>{const s=source(),p=path.join(root,'api/unbound.json');fs.writeFileSync(p,'{}');try{assert.throws(()=>copyCompiledPublicBuild(root,path.join(base,'dist-v5-extra'),s),/full-input-fingerprint/);}finally{fs.unlinkSync(p);}edit('cloudflare/wrangler.toml',Buffer.concat([fs.readFileSync(path.join(root,'cloudflare/wrangler.toml')),Buffer.from('\n# changed')]),()=>assert.throws(()=>copyCompiledPublicBuild(root,path.join(base,'dist-v5-config'),s),/full-input-fingerprint/));});
test('wrong artifact hash cannot authorize copy',()=>{assert.throws(()=>copyCompiledPublicBuild(root,path.join(base,'dist-v5-wrong'),{...source(),rawManifestSha256:'a'.repeat(64)}),/admitted-artifact/);});
test('post-validation input insertion during copy is refused and partial output is not acceptance',()=>{const s=source(),original=fs.writeFileSync,p=path.join(root,'api/during-copy.json');let fired=false;fs.writeFileSync=function(file,...args){const r=original.call(fs,file,...args);if(!fired&&String(file).includes('dist-v5-race')){fired=true;original.call(fs,p,'{}');}return r;};try{assert.throws(()=>copyCompiledPublicBuild(root,path.join(base,'dist-v5-race'),s),/full-input-drift/);assert.equal(fired,true);}finally{fs.writeFileSync=original;if(fs.existsSync(p))fs.unlinkSync(p);}});
test('signed original prior-day stamp and complete fingerprint reproduce exact bytes without writes',()=>{const oldStamp=Buffer.from(JSON.stringify(buildShaPayload(G,new Date('2026-11-23T23:59:59.123Z')),null,2)),oldManifest=Buffer.from(JSON.stringify(buildFromRepo(root,oldStamp),null,2)+'\n'),m=JSON.parse(oldManifest),receipt={productionSource:{commitSha:G,rawManifestSha256:hash(oldManifest),artifactRoot:m.root,leafCount:m.leafCount,fingerprint:productionInputFingerprint(productionInputRows(root,{candidateManifest:oldManifest,buildStamp:oldStamp}))},copiedHistoricalBuildStamp:{commitSha:G,rawSha256:hash(oldStamp)}};const before=[hash(fs.readFileSync(path.join(root,'api/build-sha.json'))),hash(fs.readFileSync(path.join(root,'api/candidate-artifact-manifest.json')))];const result=deriveStagedBuildView(root,G,receipt,oldStamp);assert.deepEqual(result.manifest,oldManifest);assertProductionManifestBytes(result.manifest,receipt.productionSource);assert.deepEqual([hash(fs.readFileSync(path.join(root,'api/build-sha.json'))),hash(fs.readFileSync(path.join(root,'api/candidate-artifact-manifest.json')))],before);const extra=path.join(root,'assets/unbound.txt');fs.writeFileSync(extra,'extra');try{assert.throws(()=>deriveStagedBuildView(root,G,receipt,oldStamp),/full-input-fingerprint/);}finally{fs.unlinkSync(extra);}assert.throws(()=>deriveStagedBuildView(root,G,{...receipt,productionSource:{...receipt.productionSource,fingerprint:'a'.repeat(24)}},oldStamp),/full-input-fingerprint/);assert.throws(()=>deriveStagedBuildView(root,G,receipt,stamp),/stamp-bytes/);});

test('unexpected target file inserted during copy is refused by complete destination inventory',()=>{const s=source(),original=fs.writeFileSync,dist=path.join(base,'dist-v5-target-extra');let fired=false;fs.writeFileSync=function(file,...args){const r=original.call(fs,file,...args);if(!fired&&String(file).startsWith(dist+path.sep)){fired=true;original.call(fs,path.join(dist,'unexpected.txt'),'unreviewed');}return r;};try{assert.throws(()=>copyCompiledPublicBuild(root,dist,s),/destination-inventory/);assert.equal(fired,true);}finally{fs.writeFileSync=original;}});

test('public input fingerprint includes served bytes, Worker/config/package and producer import closure',()=>{const rows=productionInputRows(root);for(const f of ['index.html','cloudflare/wrangler.toml','config/served-surface.json','package.json','package-lock.json',...PRODUCTION_INPUT_PRODUCERS])assert.ok(rows.some(r=>r.file===f),f);assert.match(productionInputFingerprint(rows),/^[a-f0-9]{24}$/);});

test('absent tracked obsolete shell is not copied; mandatory current shell remains required',()=>{const obsolete='assets/old.shell-abcdef1234.js';fs.writeFileSync(path.join(root,obsolete),'obsolete');git(['add',obsolete]);fs.unlinkSync(path.join(root,obsolete));const s=source(),dist=path.join(base,'dist-absent-tracked');const r=copyCompiledPublicBuild(root,dist,s);assert.ok(r.fileCount>0);assert.equal(fs.existsSync(path.join(dist,obsolete)),false);const current=shellPaths(root)[0],raw=fs.readFileSync(path.join(root,current));try{fs.unlinkSync(path.join(root,current));const currentSource=source();assert.throws(()=>copyCompiledPublicBuild(root,path.join(base,'dist-missing-current'),currentSource));}finally{fs.writeFileSync(path.join(root,current),raw);}});


}

// Source/build view regression namespace 3; synthetic local fixtures only, never native/provider acceptance.
{
const path=await import('node:path');
const {default:test}=await import("node:test");const {default:assert}=await import("node:assert/strict");const {default:fs}=await import("node:fs");const {stepBlocks}=await import("../scripts/check-ci-publisher-resilience.mjs");const {scanWorkflowYaml}=await import("../scripts/check-workflow-yaml-validity.mjs");
const D=path.resolve(import.meta.dirname,'..')+path.sep,source=f=>fs.readFileSync(D+f,'utf8'),AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const cli=source('scripts/isolated-staging-evidence.mjs'),a=cli.indexOf('    const compiledModes='),z=cli.indexOf('\n    const policy=',a),body=cli.slice(a,z)+'\nreturn frozen;';
for(const [kind,modes]of Object.entries({compiled:['--restore-staged-build-view','--request','--receive','--publish-worker-upload','--check-worker-upload','--request-production-postflight','--receive-production-postflight','--observe-production-postflight','--publish-finalization'],raw:['--project-install','--publish-install','--publish-install-native','--publish-install-native-s418','--observe','--find-request']}))test('actual CLI '+kind+' phase source guard: '+modes.join(','),()=>{for(const mode of modes){let seen;const fn=new Function('verifyFrozenSource','ROOT','args','flags',body);fn((root,G,options)=>{seen=options;return{};},'/owned',[mode],{'source-commit':'a'.repeat(40)});assert.deepEqual(seen,kind==='compiled'?{candidateArtifact:'compiled-build'}:{});}});
test('actual CLI local stage observation and request discovery can select the compiled view',()=>{for(const mode of ['--observe','--find-request']){const fn=new Function('verifyFrozenSource','ROOT','args','flags',body);const view=fn((_root,_source,options)=>options,'/owned',[mode],{'source-commit':'a'.repeat(40),'candidate-artifact':'compiled-build'});assert.deepEqual(view,{candidateArtifact:'compiled-build'});}});
function prefix(file,name){const s=source(file),n=s.indexOf('function '+name+'('),start=s.lastIndexOf('{',s.indexOf('\n',n)),v=s.indexOf('verifyFrozenSource(',start),end=s.indexOf(';',v);assert.ok(n>=0&&start>=0&&v>=0&&end>v,name);return s.slice(start+1,end+1);}
for(const [name,compiled]of [['finalizationInputs',true],['captureProductionPreflight',true],['captureProductionRollback',false],['captureProductionRollback',true],['assertProductionRollbackCurrent',true],['captureProductionPagesDeployment',true],['captureProductionWorkerUpload',true]])test('actual nested production owner guard '+name+' uses '+(compiled?'compiled':'raw'),async()=>{let seen;const stop=Error('STOP_AFTER_SOURCE_GUARD'),e=new Proxy({}, {get:(_,key)=>key==='then'?undefined:key==='verifyFrozenSource'?(_root,_G,options)=>{seen=options;throw stop;}:()=>({sourceCommit:'a'.repeat(40)})});const code=prefix('scripts/lib/production-postflight.mjs',name).replace("import('./isolated-staging-evidence.mjs')",'loadEvidence()');const fn=new AsyncFunction('loadEvidence','need','root','context',code);await assert.rejects(fn(async()=>e,ok=>assert.ok(ok),'/owned',compiled&&name==='captureProductionRollback'?{installation:{stageNative:{scope:'s419-current-existing-actor-pair-v1'}}}:{}),x=>x===stop);assert.deepEqual(seen,compiled?{candidateArtifact:'compiled-build'}:undefined);});
function workflowContract(w){assert.equal(scanWorkflowYaml(w,'proposal').length,0);assert.match(w,/runs-on: ubuntu-24\.04/);const blocks=stepBlocks(w),at=name=>blocks.findIndex(b=>b.includes('- name: '+name)),compile=at('Compile isolated production source before readiness'),pre=at('Evaluate production promotion preflight'),receive=at('Receive run-bound isolated staging observation'),restore=at('Restore exact signed staged full-build artifact view'),authorize=at('Authorize exact observed production candidate');assert.ok(compile>=0&&compile<pre&&pre<receive&&receive<restore&&restore<authorize);assert.match(blocks[compile],/run: npm run build/);assert.match(blocks[compile],/inputs\.confirm_production == true/);assert.match(blocks[compile],/configured == 'true'/);assert.match(blocks[restore],/--restore-staged-build-view/);assert.match(w,/playwright install --with-deps chromium firefox webkit/);return blocks;}
for(const f of ['.github/workflows/pages-deploy.yml','.github/workflows/cloudflare-worker-deploy.yml'])test('actual projected workflow compiles before admission, restores signed artifact before strict gate, retains3engines: '+f,()=>{const w=source(f);workflowContract(w);assert.throws(()=>workflowContract(w.replace('run: npm run build','run: echo skipped')));});
test('Pages full isolated artifact packing preserves original stamp; no raw Git archive fallback for configured context',()=>{const w=source('.github/workflows/pages-deploy.yml'),blocks=workflowContract(w),pack=blocks.find(b=>b.includes('Build clean dist (admitted compiled artifact or legacy source)')),stamp=blocks.find(b=>b.includes('Stamp honest deployed SHA'));assert.match(pack,/if \[ -n "\$ISOLATED_CONTEXT" \]/);assert.match(pack,/node scripts\/package-compiled-production\.mjs/);assert.match(pack,/else[\s\S]*git archive HEAD/);assert.match(stamp,/configured != 'true'/);assert.throws(()=>workflowContract(w.replace('- name: Compile isolated production source before readiness','- name: Removed compile')));});

for(const name of ['loadStageRuntimeAdmission','loadNativeInstallationPreflight','loadProductionPostflightContext'])test('actual readiness loader '+name+' explicitly qualifies compiled view before metadata access',async()=>{let seen;const stop=Error('STOP');const code=prefix('scripts/lib/isolated-staging-evidence.mjs',name),refs={schemaVersion:name==='loadProductionPostflightContext'?2:1,phase:'production-postflight',sourceCommit:'a'.repeat(40),transport:{}};const names=['readOwned','parseBoundedJson','exactKeys','need','verifyFrozenSource','root','file','expectedHash','id','hash','positiveInteger','isHash','spawnSync'];const values=[()=>Buffer.from('{}'),()=>refs,()=>{},ok=>assert.ok(ok),(_r,_g,o)=>{seen=o;throw stop;},'/owned','refs.json','b'.repeat(64),1,'b'.repeat(64),()=>true,()=>true,()=>({status:0,stdout:'a'.repeat(40)})];const fn=new AsyncFunction(...names,code);await assert.rejects(fn(...values),e=>e===stop);assert.deepEqual(seen,{candidateArtifact:'compiled-build'});});
test('actual production postflight factory uses compiled view and cannot enter browser before source qualification',async()=>{let seen;const stop=Error('STOP'),code=prefix('scripts/verify-provider-journey.mjs','runProductionPostflight');const fn=new AsyncFunction('options','SIGNIN_TIMEOUT_MS','assertProductionPostflightContext','productionPostflightAuthorization','verifyFrozenSource','ROOT',code);await assert.rejects(fn({context:{}},10000,()=>{},()=>({sourceCommit:'a'.repeat(40)}),(_r,_g,o)=>{seen=o;throw stop;},'/owned'),e=>e===stop);assert.deepEqual(seen,{candidateArtifact:'compiled-build'});});

test('restore preparation binds actual CI SHA/run/attempt and refuses foreign/non-dispatch before any fetch',async()=>{const s=source('scripts/lib/isolated-staging-evidence.mjs'),n=s.indexOf('function restoreStagedBuildView('),start=s.lastIndexOf('{',s.indexOf('\n',n)),end=s.indexOf('  const response=await fetch',start),code=s.slice(start+1,end)+'return true;',G='a'.repeat(40),context={transport:{runId:123,runAttempt:2}},frozen={sourceCommit:G},env={GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'workflow_dispatch',PRODUCTION_CONFIRM:'true',GITHUB_SHA:G,GITHUB_RUN_ID:'123',GITHUB_RUN_ATTEMPT:'2'},fn=new AsyncFunction('process','need','loadStageRuntimeAdmission','root','file','expectedHash','options',code),run=e=>fn({env:e},(ok,m)=>{if(!ok)throw Error(m);},async()=>({context,frozen}),'/owned','refs','b'.repeat(64),{archiveToken:'fixture',archiveTransport:{assetId:'1',sha256:'c'.repeat(64),bytes:'252'}});assert.equal(await run(env),true);for(const changed of [{GITHUB_ACTIONS:'false'},{GITHUB_EVENT_NAME:'push'},{PRODUCTION_CONFIRM:'false'},{GITHUB_SHA:'b'.repeat(40)},{GITHUB_RUN_ID:'124'},{GITHUB_RUN_ATTEMPT:'3'}])await assert.rejects(run({...env,...changed}),/staged-build-ci/);});

}

// Source/build view regression namespace 4; synthetic local fixtures only, never native/provider acceptance.
{
const {default:test}=await import("node:test");const {default:assert}=await import("node:assert/strict");const {default:fs}=await import("node:fs");const {default:path}=await import("node:path");
const D=path.resolve(import.meta.dirname,'..')+path.sep,read=f=>fs.readFileSync(D+f,'utf8'),root=path.resolve('fixture-root'),ctx={request:{workflowRunId:42,workflowRunAttempt:3}},kinds=['staging-release-browser','staging-attention-browser','obelisk-redirect-readiness'],runtime=(r,c,k)=>{assert.equal(c,ctx);return path.join(r,'.cache/isolated-staging/run-42-3',k+'.json');};
for(const [file,variable,kind]of [['scripts/run-staging-release-gate.mjs','RECEIPT_PATH',kinds[0]],['scripts/run-attention-release-gate.mjs','RECEIPT_PATH',kinds[1]],['scripts/check-obelisk-redirect-readiness.mjs','OUT',kinds[2]]])test('actual producer routing '+kind+' keeps legacy public output but scopes admitted context privately',()=>{const s=read(file),line=s.split('\n').find(l=>l.startsWith('const '+variable+' = '));assert.ok(line);const f=new Function('ROOT','isolatedContext','isolated','join','path',line+'return '+variable+';');assert.equal(f(root,null,{runtimeArtifactPath:runtime},path.join,path),path.join(root,'api',kind+'.json'));assert.equal(f(root,ctx,{runtimeArtifactPath:runtime},path.join,path),runtime(root,ctx,kind));assert.ok(s.includes('isolated.assertAdmittedContext(isolatedContext)'));});
test('existing runtime artifact owner retains admission guard and limits newly allowed receipt kinds',()=>{const s=read('scripts/lib/isolated-staging-evidence.mjs'),a=s.indexOf('export function runtimeArtifactPath('),z=s.indexOf('\nexport function evaluateVariantRoutes',a),f=new Function('assertAdmittedContext','need','path',s.slice(a,z).replace('export function','function')+';return runtimeArtifactPath;')(c=>assert.equal(c,ctx),(v,m)=>{if(!v)throw Error(m);},path);for(const k of kinds)assert.equal(f(root,ctx,k),runtime(root,ctx,k));assert.throws(()=>f(root,ctx,'unreviewed'),/runtime-artifact-kind/);assert.throws(()=>f(root,{},kinds[0]));});
test('ceremony artifact reader/hash paths consume the same private receipts when imported with actual context',()=>{const s=read('scripts/run-release-ceremony.mjs'),line=s.split('\n').find(l=>l.startsWith('export function ceremonyArtifactPath(')),helper=new Function('ROOT','isolatedContext','relative','runtimeArtifactPath',line.replace('export function','function')+';return ceremonyArtifactPath;')(root,null,path.relative,runtime);for(const k of kinds){assert.equal(helper(k), 'api/'+k+'.json');assert.equal(helper(k,ctx),path.relative(root,runtime(root,ctx,k)));}const a=s.indexOf('function currentCeremonyHashes('),z=s.indexOf('\nfunction priorReceiptHash',a),calls=[],hashFn=paths=>{calls.push(paths);return 'hash';};const hashes=new Function('isolatedContext','ceremonyArtifactPath','evidenceHash','CONTRACT_FILES',s.slice(a,z)+';return currentCeremonyHashes;')(null,helper,hashFn,['pinned-contract']);hashes('current-context.json',ctx);for(const k of kinds){assert.ok(calls[0].includes(path.relative(root,runtime(root,ctx,k))));assert.ok(!calls[0].includes('api/'+k+'.json'));}assert.ok(calls[0].includes('current-context.json'));const post=read('scripts/lib/production-postflight.mjs');assert.ok(post.includes("currentCeremonyHashes('.cache/isolated-staging/context.json',context,true)"));});
test('post-deployment hash paths use the historical owner; the ceremony itself keeps the current-time owner',()=>{
 const s=read('scripts/run-release-ceremony.mjs'),line=s.split('\n').find(l=>l.startsWith('export function ceremonyArtifactPath(')),calls=[];
 const helper=new Function('ROOT','isolatedContext','relative','runtimeArtifactPath','historicalRuntimeArtifactPath',line.replace('export function','function')+';return ceremonyArtifactPath;')(root,null,path.relative,(r,c,k)=>{calls.push('current');return runtime(r,c,k);},(r,c,k)=>{calls.push('historical');return runtime(r,c,k);});
 assert.equal(helper(kinds[0],ctx),helper(kinds[0],ctx,true));assert.deepEqual(calls,['current','historical']);assert.equal(helper(kinds[0],null,true),'api/'+kinds[0]+'.json');
 const hashes=s.slice(s.indexOf('function currentCeremonyHashes('),s.indexOf('function priorReceiptHash'));for(const k of kinds)assert.ok(hashes.includes("ceremonyArtifactPath('"+k+"',context,historical)"));
 // Only the post-deployment preflight capture asks for it; every call inside the ceremony keeps the default.
 assert.ok(read('scripts/lib/production-postflight.mjs').includes("currentCeremonyHashes('.cache/isolated-staging/context.json',context,true)"));
 assert.equal(s.split('historicalRuntimeArtifactPath').length-1,2);assert.equal(s.split('currentCeremonyHashes(isolatedArgs?.file || null)').length-1,2);
});
test('actual ceremony sends same context to all3 probes and keeps11 required step contract',()=>{const s=read('scripts/run-release-ceremony.mjs');assert.ok(s.includes("'scripts/check-obelisk-redirect-readiness.mjs',isolatedCli"));assert.ok(s.includes("'scripts/run-staging-release-gate.mjs', [`--url=${CANONICAL_STAGING}`,...isolatedCli]"));assert.ok(s.includes("'scripts/run-attention-release-gate.mjs', [`--url=${CANONICAL_STAGING}`,...isolatedCli]"));for(const k of kinds)assert.ok(s.includes("ceremonyArtifactPath('"+k+"')"));const m=s.match(/const EXPECTED_STEP_IDS = (\[[^;]+\]);/);assert.equal(new Function('return '+m[1])().length,11);});

}

// Source/build view runtime successor regressions; synthetic fixtures, never native/provider acceptance.
{
const {default:test}=await import('node:test');const {default:assert}=await import('node:assert/strict');const {default:fs}=await import('node:fs');const {default:path}=await import('node:path');const {pathToFileURL}=await import('node:url');const {createHash}=await import('node:crypto');
const expectedBinding='.cache/S418/production-runtime-only-v1/PRODUCTION_RUNTIME_BINDING.json',historicalBinding='.cache/S416/native-selected-journey-v4/SOURCE_BINDINGS.json',expectedHelper='.cache/S416/native-selected-journey-v4/runtime-provenance.mjs';
function runtimeFixture(){
 const source=fs.readFileSync(new URL('../scripts/verify-provider-journey.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n'),start=source.indexOf('async function admitProductionBrowserRuntime('),end=source.indexOf('\n}\n',start)+2;assert.ok(start>=0&&end>start);
 const actual=source.slice(start,end);assert.ok(actual.includes("bindingFile='"+expectedBinding+"'"));assert.ok(actual.includes("helperFile='"+expectedHelper+"'"));
 // Substitute only module loading with disclosed in-memory fixture modules. The actual path/pin/recheck body executes unchanged.
 const body=actual.replaceAll('await import(','await loadModule(').replace('createRequire(import.meta.url)','fixtureCreateRequire(fixtureModuleUrl)');
 const root=path.resolve('runtime-admission-fixture'),hash=b=>createHash('sha256').update(b).digest('hex'),binding={node:{sha256:'a'.repeat(64)},playwrightRuntime:{fixture:true}},rawBinding=Buffer.from(JSON.stringify(binding)),rawHelper=Buffer.from('fixture-helper'),descriptor={dependencyRows:[{file:expectedBinding,sha256:hash(rawBinding)},{file:expectedHelper,sha256:hash(rawHelper)}]},policyFile='config/isolated-staging-admission.json',files=new Map([[expectedBinding,rawBinding],[expectedHelper,rawHelper],[policyFile,Buffer.from(JSON.stringify({productionPostflightProducer:descriptor}))]]),reads=[],loads=[],helperCalls=[],chromium={launch(){throw Error('FIXTURE_BROWSER_LAUNCH_FORBIDDEN');}},browser={executablePath:'fixture-no-browser',sha256:'b'.repeat(64)};
 const helper={assertProtectedBrowserRuntime(r,b,channel){assert.equal(r,root);assert.deepEqual(b,binding);assert.equal(channel,'chrome');helperCalls.push(channel);return {...browser};}};
 const factory=new Function('ROOT','path','process','readOwned','validateProductionProducerDescriptor','postflightHash','pathToFileURL','loadModule','fixtureCreateRequire','fixtureModuleUrl',body+';return admitProductionBrowserRuntime;');
 const run=factory(root,path,{cwd:()=>root},(r,file)=>{assert.equal(r,root);reads.push(file);assert.ok(files.has(file));return files.get(file);},(r,d)=>{assert.equal(r,root);assert.ok(d&&Array.isArray(d.dependencyRows));return d;},hash,pathToFileURL,async url=>{loads.push(url);return url===pathToFileURL(path.join(root,expectedHelper)).href?helper:{chromium};},()=>file=>{assert.equal(file,path.join(root,'node_modules/playwright/index.js'));return {chromium};},'file:///fixture.mjs');
 return {run,files,reads,loads,helperCalls,browser,policyFile,descriptor,hash};
}
test('production runtime admission uses fixed runtime-only binding with unchanged historical helper',async()=>{
 const f=runtimeFixture(),admitted=await f.run(null);assert.equal(admitted.channel,'chrome');assert.equal(f.loads.length,2);assert.ok(f.reads.includes(expectedBinding));assert.ok(f.reads.includes(expectedHelper));assert.ok(!f.reads.includes(historicalBinding));assert.equal(admitted.facts.bindingSha256,f.hash(f.files.get(expectedBinding)));assert.deepEqual(admitted.recheck(),admitted.facts);assert.equal(f.helperCalls.length,2);
});
test('production runtime admission refuses historical-only descriptor and changed new binding bytes before module loading',async()=>{
 const old=runtimeFixture(),p=JSON.parse(old.files.get(old.policyFile));p.productionPostflightProducer.dependencyRows[0].file=historicalBinding;old.files.set(old.policyFile,Buffer.from(JSON.stringify(p)));await assert.rejects(()=>old.run('chrome'),/production runtime source pin missing/);assert.equal(old.loads.length,0);
 const drift=runtimeFixture();drift.files.set(expectedBinding,Buffer.from(JSON.stringify({node:{sha256:'c'.repeat(64)},playwrightRuntime:{fixture:true}})));await assert.rejects(()=>drift.run('chrome'),/production runtime source pin changed/);assert.equal(drift.loads.length,0);
});
test('production runtime recheck retains exact policy, runtime binding, helper and actual browser pin refusals',async()=>{
 for(const [mutate,error]of [
  [f=>f.files.set(f.policyFile,Buffer.from('{}')),/production runtime policy changed/],
  [f=>f.files.set(expectedBinding,Buffer.from('{}')),/production runtime source pin changed/],
  [f=>f.files.set(expectedHelper,Buffer.from('changed-helper')),/production runtime source pin changed/],
  [f=>{f.browser.sha256='c'.repeat(64);},/production browser changed/],
 ]){const f=runtimeFixture(),admitted=await f.run('chrome');mutate(f);assert.throws(()=>admitted.recheck(),error);}
});
}
// Original PUBLIC transport regressions use synthetic local bytes, never a provider download.
import {createHash as oaCreateHash} from 'node:crypto';
import {gzipSync as oaGzip} from 'node:zlib';
import {buildManifest as oaBuildManifest,CORE_PATHS as oaCore,OBSERVED_PATHS as oaObserved} from '../scripts/build-candidate-artifact-manifest.mjs';
import {buildShaPayload as oaBuildStamp} from '../scripts/generate-build-sha.mjs';
import {unpackOriginalPublicArchive as oaUnpack,admitOriginalPublicArchive as oaAdmit,originalArchiveObjectName as oaObject,ORIGINAL_SOURCE_MEMBER as oaMetadata,installOriginalPublicFiles as oaInstall,fetchOriginalArchiveAsset as oaFetch} from '../scripts/lib/staging-archive.mjs';
const oaHash=x=>oaCreateHash('sha256').update(x).digest('hex'),oaEncode=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
function oaTar(entries){const records=[];for(const[file,raw,type='0',size=raw.length]of entries){const h=Buffer.alloc(512);h.write(file,0,100,'ascii');const oct=(n,a,l)=>h.write(n.toString(8).padStart(l-1,'0')+'\0',a,l,'ascii');oct(0o644,100,8);oct(0,108,8);oct(0,116,8);oct(size,124,12);oct(1,136,12);h.fill(32,148,156);h.write(type,156,1,'ascii');h.write('ustar\0',257,6,'ascii');h.write('00',263,2,'ascii');let sum=0;for(const x of h)sum+=x;h.write(sum.toString(8).padStart(6,'0')+'\0 ',148,8,'ascii');records.push(h,raw,Buffer.alloc((512-raw.length%512)%512));}records.push(Buffer.alloc(1024));return oaGzip(Buffer.concat(records));}
function oaFixture({strippedShell=false,extraPublic=[]}={}){
 const frozen={sourceCommit:'a'.repeat(40),sourceTreeSha:'b'.repeat(40),verifierContractSha256:'c'.repeat(64)},sourceMap=new Map(oaCore.map(f=>[f,Buffer.from(f.endsWith('.json')?'{}':'fixture '+f)]));
 const stamp=Buffer.from(JSON.stringify(oaBuildStamp(frozen.sourceCommit,new Date('2026-01-02T03:04:05.000Z')),null,2));sourceMap.set('api/build-sha.json',stamp);
 const shellBody=Buffer.from('globalThis.originalArchiveFixture=true;'),shell='assets/example.shell-'+oaHash(shellBody).slice(0,10)+'.js';sourceMap.set(shell,shellBody);sourceMap.set('assets/shell-manifest.json',oaEncode({generatedAt:'2026-01-02',bundles:[shell]}));
 const observed=new Map(oaObserved.map(f=>[f,Buffer.from('{}')])),manifest=oaBuildManifest(sourceMap,frozen.sourceCommit,'2026-01-02',observed);if(strippedShell)manifest.leaves.find(r=>r.path===shell).volatileFieldsStripped=[];
 const manifestRaw=oaEncode(manifest),long='assets/og/news/2026-10-25--litpivot-developing-research-ideas-through-dynamic-contextualization-within-the--satire--640.avif';
 const publicFiles=new Map([...sourceMap,...observed,['api/candidate-artifact-manifest.json',manifestRaw],['api/heartbeat.json',Buffer.from('{"generatedAt":"original"}\n')],['studio-hub/src/config/runtimeConfig.js',Buffer.from('export const publicRuntime=true;')],[long,Buffer.from('long-name-public-fixture')],...extraPublic.map(f=>[f,Buffer.from('public-path-fixture')])]);
 const local=new Map([['config/csp-policy.mjs',Buffer.from('export const fixture=true;')]]),rows=[...publicFiles].filter(([f])=>f!==shell).map(([file,b])=>({file,bytes:b.length,sha256:oaHash(b)})).concat([...local].map(([file,b])=>({file,bytes:b.length,sha256:oaHash(b)}))).sort((a,b)=>a.file<b.file?-1:a.file>b.file?1:0);
 const snapshot={schemaVersion:1,session:418,scope:'s418-current-materializer-snapshot-v1',...frozen,rows,productionManifest:manifest,productionManifestSha256:oaHash(manifestRaw),buildStampSha256:oaHash(stamp)},snapshotRaw=oaEncode(snapshot),files=new Map([...publicFiles].map(([f,b])=>[oaObject(f),b]));files.set(oaMetadata,snapshotRaw);
 const receipt={lineage:{sourceSnapshotSha256:oaHash(snapshotRaw)},productionSource:{rawManifestSha256:oaHash(manifestRaw),artifactRoot:manifest.root,leafCount:manifest.leafCount,fingerprint:oaHash(JSON.stringify(rows)).slice(0,24)},copiedHistoricalBuildStamp:{rawSha256:oaHash(stamp)}};
 const currentInputs=rows.map(r=>r.file==='api/heartbeat.json'?{...r,bytes:20,sha256:'d'.repeat(64)}:{...r}),policy=JSON.parse(fs.readFileSync(new URL('../config/served-surface.json',import.meta.url)));
 const options={frozen,receipt,policy,currentInputs,readLocal:f=>{assert.ok(local.has(f),'only nonpublic source is read locally');return local.get(f);},rawSourceRows:[{file:'config/csp-policy.mjs',sha256:oaHash(local.get('config/csp-policy.mjs'))}]};
 return {files,options,publicFiles,local,shell,long,admit:()=>oaAdmit(files,options)};
}
test('original PUBLIC archive: authenticated original heartbeat reconstructs full source before any write; long basename uses fixed objects',()=>{const f=oaFixture(),a=f.admit();assert.equal(path.basename(f.long).length,109);assert.equal(oaObject(f.long).split('/')[1].length,64);assert.deepEqual(a.projected,a.snapshot.rows);assert.deepEqual(a.publicFiles.get(f.long),f.publicFiles.get(f.long));assert.ok(a.publicFiles.has(f.shell));const raw=oaTar([...f.files]);assert.equal(oaUnpack(raw,oaHash(raw),raw.length).size,f.files.size);});
test('original PUBLIC archive: source metadata, raw member, unknown object and missing object refusals',()=>{for(const mutate of[f=>f.files.set(oaMetadata,Buffer.from('{}')),f=>f.files.set(oaObject('api/heartbeat.json'),Buffer.from('tampered')),f=>f.files.set('objects/'+'f'.repeat(64),Buffer.from('extra')),f=>f.files.delete(oaObject('index.html'))]){const f=oaFixture();mutate(f);assert.throws(f.admit);}});
test('original PUBLIC archive: ignored shell requires raw unstripped candidate authority',()=>{const f=oaFixture();f.files.set(oaObject(f.shell),Buffer.from('changed'));assert.throws(f.admit,/unstripped-shell-authority/);assert.throws(oaFixture({strippedShell:true}).admit,/unstripped-shell-authority/);});
test('original PUBLIC archive: no private source replacement, incomplete input membership or fingerprint waiver',()=>{let f=oaFixture();f.local.set('config/csp-policy.mjs',Buffer.from('changed'));assert.throws(f.admit,/complete-source-row/);f=oaFixture();f.options.currentInputs.push({file:'api/extra.json',bytes:0,sha256:'0'.repeat(64)});assert.throws(f.admit,/complete-current-membership/);f=oaFixture();f.options.receipt.productionSource.fingerprint='0'.repeat(24);assert.throws(f.admit,/full-production-input-fingerprint/);});
test('original PUBLIC archive: gzip CRC, archive size/hash, traversal, links, duplicates, truncation and oversized members reject',()=>{const entries=[['data.txt',Buffer.from('data')]],good=oaTar(entries);assert.throws(()=>oaUnpack(good,'0'.repeat(64),good.length));assert.throws(()=>oaUnpack(good,oaHash(good),good.length+1));const crc=Buffer.from(good);crc[crc.length-5]^=1;assert.throws(()=>oaUnpack(crc,oaHash(crc),crc.length));for(const es of[[['../escape',Buffer.from('x')]],[['link',Buffer.from(''),'2']],[...entries,...entries],[['huge',Buffer.from(''),'0',67108865]]]){const raw=oaTar(es);assert.throws(()=>oaUnpack(raw,oaHash(raw),raw.length));}const cut=good.subarray(0,-4);assert.throws(()=>oaUnpack(cut,oaHash(cut),cut.length));});
test('original PUBLIC archive: metadata/HEAD probe never follows CDN or reads binary body',async()=>{const calls=[],transport={assetId:'123',sha256:'a'.repeat(64),bytes:'252'};const out=await oaFetch(transport,{token:'fixture-token',probe:true,fetchImpl:async(url,init)=>{calls.push({url,method:init.method});if(init.method==='GET')return new Response(JSON.stringify({id:123,state:'uploaded',size:252,digest:'sha256:'+transport.sha256,name:'s418-original-public-probe-fixture.tgz'}));assert.equal(init.method,'HEAD');return new Response(null,{status:302,headers:{location:'https://release-assets.githubusercontent.com/fixture?private=signed'}});}});assert.equal(out.binaryReadVerified,false);assert.equal(out.raw,null);assert.equal(calls.length,2);assert.deepEqual(calls.map(r=>r.method),['GET','HEAD']);assert.equal(out.redirectHost,'release-assets.githubusercontent.com');assert.ok(!JSON.stringify(out).includes('private='));});
test('original PUBLIC archive: corrupt asset metadata and foreign HEAD redirect reject without binary GET',async()=>{for(const bad of[{digest:'sha256:'+'0'.repeat(64)},{id:124},{size:253}]){let calls=0;await assert.rejects(oaFetch({assetId:'123',sha256:'a'.repeat(64),bytes:'252'},{token:'fixture',probe:true,fetchImpl:async()=>{calls++;return new Response(JSON.stringify({id:123,state:'uploaded',size:252,digest:'sha256:'+'a'.repeat(64),name:'s418-original-public-probe-fixture.tgz',...bad}));}}));assert.equal(calls,1);}await assert.rejects(oaFetch({assetId:'123',sha256:'a'.repeat(64),bytes:'252'},{token:'fixture',probe:true,fetchImpl:async(_url,init)=>init.method==='GET'?new Response(JSON.stringify({id:123,state:'uploaded',size:252,digest:'sha256:'+'a'.repeat(64),name:'s418-original-public-probe-fixture.tgz'})):new Response(null,{status:302,headers:{location:'https://evil.test/object'}})}),/fixed-asset-head-redirect/);});
test('original PUBLIC archive: changed-only install, whole-input preapply refusal and synchronous final check',()=>{const f=oaFixture(),a=f.admit(),root=fs.mkdtempSync(path.join(os.tmpdir(),'original-public-'));for(const[file,b]of f.publicFiles){const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}fs.writeFileSync(path.join(root,'api/heartbeat.json'),'new clock');const fixed=path.join(root,'index.html'),before=fs.statSync(fixed).mtimeMs;let pre=0,post=0;const result=oaInstall(root,a,{proofDirectory:'.cache/isolated-staging/run-1-1/original-public',preApplyCheck:()=>{pre++;},finalCheck:()=>{post++;}});assert.equal(result.changedCount,1);assert.equal(result.unchangedCount,f.publicFiles.size-1);assert.equal(fs.statSync(fixed).mtimeMs,before);assert.equal(pre,2);assert.equal(post,1);assert.deepEqual(fs.readFileSync(path.join(root,'api/heartbeat.json')),f.publicFiles.get('api/heartbeat.json'));const root2=fs.mkdtempSync(path.join(os.tmpdir(),'original-public-refuse-'));assert.throws(()=>oaInstall(root2,f.admit(),{proofDirectory:'.cache/isolated-staging/run-1-1/original-public',preApplyCheck:()=>{throw Error('whole-input-drift');},finalCheck:()=>{}}),/whole-input-drift/);assert.deepEqual(fs.readdirSync(root2),[]);assert.throws(()=>oaInstall(root2,f.admit(),{proofDirectory:'.cache/isolated-staging/run-1-1/original-public',preApplyCheck:()=>{},finalCheck:async()=>{}}),/sync-checks/);assert.deepEqual(fs.readdirSync(root2),[]);});

import {packOriginalPublicDist as oaPack} from '../scripts/package-compiled-production.mjs';
test('original PUBLIC archive: nested public config preserved; root private/config/scripts/env never admitted',()=>{const f=oaFixture();assert.ok(f.admit().publicFiles.has('studio-hub/src/config/runtimeConfig.js'));for(const p of ['config/leak.json','scripts/leak.js','api/.env','api/.env.local','api/secrets/leak.json','api/node_modules/leak.json'])assert.throws(oaFixture({extraPublic:[p]}).admit);});
test('original PUBLIC archive: encoded producer packs original public dist and later exact snapshot without changing either',()=>{const f=oaFixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'original-pack-')),dist=path.join(root,'.cache/S418/original-public-archive/dist'),out=path.join(root,'.cache/S418/original-public-archive/production-original-'+f.options.frozen.sourceCommit+'.tgz');for(const[file,b]of [...f.publicFiles,...f.local]){const p=path.join(f.publicFiles.has(file)?dist:root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}fs.mkdirSync(path.join(root,'config'),{recursive:true});fs.writeFileSync(path.join(root,'config/served-surface.json'),JSON.stringify(f.options.policy));const tarFile=path.join(root,'fixture-tar');fs.writeFileSync(tarFile,'not executed');const before=fs.readFileSync(path.join(dist,'api/heartbeat.json'));let called=0;const result=oaPack(root,dist,f.files.get(oaMetadata),{tarFile,tarSha256:oaHash('not executed'),archiveFile:out,run:(exe,args,opt)=>{called++;assert.equal(exe,tarFile);assert.ok(args.includes('--format=ustar'));const names=fs.readFileSync(args.at(-1),'utf8').split('\0').filter(Boolean);assert.ok(names.every(n=>n===oaMetadata||/^objects\/[a-f0-9]{64}$/.test(n)));fs.writeFileSync(out,oaTar(names.map(n=>[n,fs.readFileSync(path.join(opt.cwd,n))])));return {status:0};}});assert.equal(called,1);assert.equal(result.sourceSnapshotSha256,f.options.receipt.lineage.sourceSnapshotSha256);assert.deepEqual(fs.readFileSync(path.join(dist,'api/heartbeat.json')),before);assert.ok(oaUnpack(fs.readFileSync(out),result.sha256,result.bytes).has(oaObject(f.long)));});

test('original PUBLIC archive: production binary transport follows only fixed official asset redirect without credential forwarding',async()=>{const raw=oaTar([['fixture',Buffer.from('data')]]),G='a'.repeat(40),transport={assetId:'123',sha256:oaHash(raw),bytes:String(raw.length)},calls=[];const r=await oaFetch(transport,{token:'fixture-token',sourceCommit:G,fetchImpl:async(url,init)=>{calls.push({url,init});if(init.headers.accept==='application/vnd.github+json')return Response.json({id:123,state:'uploaded',size:raw.length,digest:'sha256:'+transport.sha256,name:'production-original-'+G+'.tgz'});if(url.includes('api.github.com'))return new Response(null,{status:302,headers:{location:'https://release-assets.githubusercontent.com/fixture?signature=local'}});assert.equal(init.headers.authorization,undefined);return new Response(raw);}});assert.deepEqual(r.raw,raw);assert.equal(calls.length,3);assert.equal(calls[2].init.redirect,'error');await assert.rejects(oaFetch({...transport,sha256:'0'.repeat(64)},{token:'fixture',sourceCommit:G,fetchImpl:async()=>Response.json({id:123,state:'uploaded',size:raw.length,digest:'sha256:'+transport.sha256,name:'production-original-'+G+'.tgz'})}),/immutable-asset-metadata/);});
test('original PUBLIC archive: synchronous thenable cannot masquerade as completed final validation',()=>{const f=oaFixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'original-thenable-'));for(const[file,b]of f.publicFiles){const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}assert.throws(()=>oaInstall(root,f.admit(),{proofDirectory:'.cache/isolated-staging/run-1-1/original-public',preApplyCheck:()=>{},finalCheck:()=>Promise.resolve(true)}),/install-failed-inspect-first/);const result=JSON.parse(fs.readFileSync(path.join(root,'.cache/isolated-staging/run-1-1/original-public/RESULT.json')));assert.equal(result.completed,false);assert.equal(result.inspectFirst,true);assert.match(result.error,/async-postcondition-refused/);});
test('Worker source map may differ only in the path fields the upload tool rewrites',()=>{
 const root=path.resolve(os.tmpdir(),'vs-map'),bundleDirectory=path.join(root,'.cache','run','worker-build'),entryDirectory=path.join(root,'cloudflare');
 const base={version:3,sourcesContent:['a','b'],mappings:'AAAA',names:['x']};
 const emitted={...base,sourceRoot:bundleDirectory,sources:['../../../config/policy.mjs','../../../cloudflare/worker.js']};
 const uploaded={...base,file:'worker.js',sources:['../config/policy.mjs','worker.js']};
 const check=(up,out=emitted)=>uploadedSourceMapMatches('worker.js.map',Buffer.from(typeof up==='string'?up:JSON.stringify(up)),Buffer.from(JSON.stringify(out)),{bundleDirectory,entryDirectory});
 assert.equal(check(uploaded),true);assert.equal(check({...uploaded,sourceRoot:''}),true);
 for(const bad of [{...uploaded,mappings:'AAAC'},{...uploaded,sourcesContent:['a','changed']},{...uploaded,names:[]},{...uploaded,extra:1},{...uploaded,file:'other.js'},{...uploaded,file:undefined},
  {...uploaded,sources:['worker.js','../config/policy.mjs']},{...uploaded,sources:['../config/policy.mjs']},{...uploaded,sources:['../config/other.mjs','worker.js']},{...uploaded,sourceRoot:'elsewhere'},{...uploaded,sources:'worker.js'},[],'not json'])assert.equal(check(bad),false);
 assert.equal(check(uploaded,{...emitted,sourceRoot:root}),false);
});
test('uploaded Worker code stays byte-exact while its rewritten map is accepted',async()=>{
 const resource={bindings:[{name:'OWN',type:'secret_text'}]},settings={bindings:[{name:'OWN',type:'secret_text'}]},body='export default {};';
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'vs-map-')),bundleDirectory=path.join(root,'build'),entryDirectory=path.join(root,'cloudflare');fs.mkdirSync(bundleDirectory);
 fs.writeFileSync(path.join(bundleDirectory,'worker.js'),body);fs.writeFileSync(path.join(bundleDirectory,'worker.js.map'),JSON.stringify({version:3,sourceRoot:bundleDirectory,sources:['../cloudflare/worker.js'],mappings:'AAAA'}));
 const map={version:3,file:'worker.js',sources:['worker.js'],mappings:'AAAA'},module=(name,text)=>({name,content_base64:Buffer.from(text).toString('base64')});
 const read=(code,uploadedMap,options={bundleDirectory,entryDirectory})=>readProductionWorker({},{...options,getSecret:async()=> 'fixture',fetchImpl:async u=>{
  if(u.endsWith('/deployments'))return Response.json({success:true,result:{deployments:[{versions:[{version_id:V,percentage:100}]}]}});
  if(u.endsWith('/versions/'+V))return Response.json({success:true,result:{id:V,resources:resource}});
  if(u.endsWith('/settings'))return Response.json({success:true,result:settings});
  return Response.json({success:true,result:{id:V,main_module:'worker.js',modules:[module('worker.js',code),module('worker.js.map',JSON.stringify(uploadedMap))]}});
 }});
 try{assert.equal((await read(body,map)).workerVersionId,V);
  await assert.rejects(()=>read(body+'//changed',map),/uploaded-bundle-source/);
  await assert.rejects(()=>read(body,{...map,mappings:'AAAC'}),/uploaded-bundle-source/);
  await assert.rejects(()=>read(body,map,{bundleDirectory}),/uploaded-bundle-source/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
