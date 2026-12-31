// contract-files: scripts/news-draft-edition.mjs scripts/generate-news-art.mjs scripts/author-news-edition.mjs scripts/lib/desk-subscription-author.mjs scripts/build-news-desk.mjs scripts/lib/desk-art-provenance.mjs scripts/lib/desk-article-art.mjs scripts/lib/desk-email-art.mjs scripts/prepare-desk-email.mjs scripts/build-desk-dispatch-digest.mjs scripts/desk-art-autopilot.mjs .github/workflows/desk-dispatch-digest.yml
import { fileURLToPath } from 'node:url';
import { planIngest, parseReviewed } from '../scripts/ingest-news-art.mjs';
import { DESK_ART_PRODUCERS, beginArticleArtRender, sealArticleArtRender, articleArtOutputs, articleArtProofPath, validateArticleArtProof } from '../scripts/lib/desk-art-provenance.mjs';
import { renderArticleArt } from '../scripts/lib/desk-article-art.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { imageHash, inspectDeskEmailArt, verifyDeskEmailArt, deskArtGenerationCommands, validDeskDate } from '../scripts/lib/desk-email-art.mjs';
import { prepareDeskEmail, parsePreparationArgs } from '../scripts/prepare-desk-email.mjs';
import { main as digest, SITE, BREVO_API } from '../scripts/build-desk-dispatch-digest.mjs';
import { explicitArtScope, scopedPendingImages, existingArtPreparation, pendingImages, ingestScopeArgs, reviewArtRounds, refreshIngestedArtProvenance, reviewedDeskResumeSnapshot, admitReviewedDeskResume, SUBSCRIPTION_WORKTREE_SOURCES as resumeAuthorSources } from '../scripts/desk-art-autopilot.mjs';
import { normalizeRaster } from '../scripts/ingest-news-art.mjs';
import { EDITORIAL_PANEL_BUDGETS, SATIRE_CARTOON_BUDGETS } from '../scripts/lib/news-memes.mjs';

const DATE='2026-11-09', now=new Date(DATE+'T23:30:00Z');
// Encode valid PNG bytes locally; decoder CRC strictness differs across platforms.
const png=await sharp(Buffer.from([255,255,255,255]),{raw:{width:1,height:1,channels:4}}).png().toBuffer();
function fixture({count=1,cartoon=false}={}) {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'desk-email-art-'));
 const write=(file,bytes)=>{const target=path.join(root,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);};
 for(const file of DESK_ART_PRODUCERS)write(file,fs.readFileSync(new URL('../'+file,import.meta.url)));
 const day={date:DATE,simulated:false,leadSlug:'story-0',stories:[]};
 for(let i=0;i<count;i++){
  const slug='story-'+i,id=DATE+'--'+slug,source='data/news-desk/art/'+id+'.png';
  const story={slug,headline:'Fixture headline '+i,hook:'Fixture summary',edition:'wire',stances:[],body:[{voice:'dot',text:'Fixture source text'}],memeLine:{personaId:'dot',text:'A fixture joke'},visual:{artSource:source,alt:'Fixture image',generatedArt:true,pixelInspection:{kind:'source-raster',reviewed:true,reviewer:'offline fixture',sha256:imageHash(png),entropy:6,semanticVerified:false}}};
  write(source,png);write('assets/og/news/'+id+'.png',png);
  for(const suffix of Object.keys(EDITORIAL_PANEL_BUDGETS))write('assets/og/news/'+id+'--meme'+suffix,png);
  write('assets/og/news/'+id+'--meme--640.webp',png);
  if(cartoon){
   const artSource='data/news-desk/art/'+id+'--satire.png';
   story.visual.satireCartoon={artSource,kind:'satire-cartoon',sha256:imageHash(png),reviewer:'offline fixture',semanticVerified:false,caricature:false,persona:'dot',register:'chart',caption:story.memeLine.text,alt:'AI-generated satirical cartoon showing a clearly imaginary fixture illustration for an offline article workflow test.'};
   write(artSource,png);for(const suffix of Object.keys(SATIRE_CARTOON_BUDGETS))write('assets/og/news/'+id+'--satire'+suffix,png);
  }
  day.stories.push(story);
  // Explicit mock encoder buffers for gate-unit tests. Actual encoder is
  // exercised separately below; these receipts are never production artifacts.
  for(const kind of cartoon?['banner','satire']:['banner']){
   const buffers=Object.fromEntries(articleArtOutputs(DATE,slug,kind).map(file=>[file,png]));
   for(const [file,bytes]of Object.entries(buffers))write(file,bytes);
   sealArticleArtRender(root,beginArticleArtRender(root,day,story,kind),day,story,buffers);
  }
 }
 const save=()=>write('data/news-desk/days/'+DATE+'.json',JSON.stringify(day));save();
 const inspect=()=>inspectDeskEmailArt({root,day});
 return{root,day,save,write,inspect,clean:()=>fs.rmSync(root,{recursive:true,force:true})};
}
function siteFetch(root,{status=200,mime='image/png',wrongBytes=false,throws=false,brevoStatus='none'}={}){
 const calls=[];
 const fetchImpl=async(url,init={})=>{
  calls.push({url,method:init.method||'GET'});
  if(url.startsWith(BREVO_API)){
   if(brevoStatus==='none')throw Error('Mail provider must not be called');
   if(url.includes('/emailCampaigns?'))return new Response(JSON.stringify({campaigns:brevoStatus==='sent'?[{id:7,name:'desk-dispatch-'+DATE,status:'sent'}]:[]}),{status:200});
   if(url.endsWith('/sendNow')){if(brevoStatus==='ambiguous')throw Error('ambiguous transport');return new Response(null,{status:204});}
   return new Response(JSON.stringify(url.endsWith('/smtp/email')?{messageId:'fixture-id'}:url.endsWith('/emailCampaigns')?{id:9}:{status:'queued'}),{status:201});
  }
  assert.equal(new URL(url).origin,SITE);assert.ok(init.signal);
  if(init.method==='HEAD')return new Response(null,{status:200});
  assert.equal(init.redirect,'error');if(throws)throw Error('fixture timeout');
  const file=path.join(root,new URL(url).pathname.slice(1));
  return new Response(wrongBytes?Buffer.from('old pixels'):fs.readFileSync(file),{status,headers:{'content-type':mime}});
 };
 return{calls,fetchImpl};
}
const quiet=async fn=>{const log=console.log;console.log=()=>{};try{return await fn();}finally{console.log=log;}};

test('required reviewed banner passes without an undeclared optional cartoon',()=>{
 const f=fixture();try{assert.equal(f.inspect().ready,true);assert.deepEqual(f.inspect().rows.map(r=>r.kind),['banner']);assert.equal(deskArtGenerationCommands(f.inspect()).length,0);}finally{f.clean();}
});

test('final ingest refresh uses the actual encoder after satire changes full-story provenance',async()=>{
 const f=fixture({count:2});try{
  const story=f.day.stories[0],id=DATE+'--'+story.slug,source=story.visual.artSource;
  const sourceBefore=fs.readFileSync(path.join(f.root,source));
  const unrelated=[...articleArtOutputs(DATE,'story-1','banner'),articleArtProofPath(DATE,'story-1','banner')]
   .map(file=>({file,bytes:fs.readFileSync(path.join(f.root,file))}));
  story.visual.satireCartoon={artSource:'data/news-desk/art/'+id+'--satire.png',kind:'satire-cartoon',sha256:imageHash(png),reviewer:'offline fixture',semanticVerified:false,caricature:false,persona:'dot',register:'chart',caption:story.memeLine.text,alt:'AI-generated satirical cartoon showing an imaginary fixture illustration for an offline workflow test.'};
  f.write(story.visual.satireCartoon.artSource,png);f.save();
  await renderArticleArt(f.root,f.day,story,'satire');
  assert.deepEqual(f.inspect().rows.find(r=>r.slug===story.slug&&r.kind==='banner').reasons,['derivative-provenance-stale-inputs']);
  assert.equal(f.inspect().rows.find(r=>r.kind==='satire').ready,true);
  const dayBefore=fs.readFileSync(path.join(f.root,'data/news-desk/days/'+DATE+'.json')),calls=[];
  const result=await refreshIngestedArtProvenance({root:f.root,approved:{banner:[],satire:[id+'@'+imageHash(png).slice(0,16)+'+none']},runNode:async(...args)=>{
   calls.push(args);await renderArticleArt(f.root,f.day,story,'banner');return{status:0};
  }});
  assert.deepEqual(calls,[['scripts/build-news-desk.mjs','--rebuild','--refresh-art-only',DATE+'/'+story.slug]]);
  assert.deepEqual(result,{selectedStories:1,refreshedBanners:[DATE+'/'+story.slug]});assert.equal(f.inspect().ready,true);
  assert.ok(fs.readFileSync(path.join(f.root,source)).equals(sourceBefore));
  assert.ok(fs.readFileSync(path.join(f.root,'data/news-desk/days/'+DATE+'.json')).equals(dayBefore));
  for(const row of unrelated)assert.ok(fs.readFileSync(path.join(f.root,row.file)).equals(row.bytes),row.file);
 }finally{f.clean();}
});

test('final ingest refresh refuses unreviewed source before any encoder invocation',async()=>{
 const f=fixture();try{f.day.stories[0].visual.pixelInspection.reviewed=false;f.save();let calls=0;
  await assert.rejects(refreshIngestedArtProvenance({root:f.root,approved:{banner:[DATE+'--story-0@'+imageHash(png).slice(0,16)],satire:[]},runNode:()=>{calls++;throw Error('must not encode');}}),/source\/derivative repair/);
  assert.equal(calls,0);
 }finally{f.clean();}
});

test('final ingest refresh refuses failed encoding and a false successful no-op',async()=>{
 const f=fixture();try{f.day.stories[0].hook+=' changed';f.save();const options={root:f.root,approved:{banner:[DATE+'--story-0@'+imageHash(png).slice(0,16)],satire:[]}};
  await assert.rejects(refreshIngestedArtProvenance({...options,runNode:()=>({status:1})}),/encoding failed/);
  await assert.rejects(refreshIngestedArtProvenance({...options,runNode:()=>({status:0})}),/remains unverified/);
  assert.equal(f.inspect().ready,false);
 }finally{f.clean();}
});

async function reviewedResumeFixture(){
 const art=fixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'desk-reviewed-resume-')),worktree=path.join(root,'.cache/desk-art-staging/_wt');fs.mkdirSync(worktree,{recursive:true});fs.cpSync(art.root,worktree,{recursive:true});art.clean();
 const write=(file,bytes)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);};
 const common=path.join(root,'.git'),gitDir=path.join(common,'worktrees','resume');fs.mkdirSync(gitDir,{recursive:true});write(path.join(worktree,'.git'),'gitdir: '+gitDir+'\n');
 for(const file of resumeAuthorSources){let data=fs.existsSync(path.join(worktree,file))?fs.readFileSync(path.join(worktree,file)):Buffer.from('fixture source');write(path.join(worktree,file),data);write(path.join(root,file),file==='scripts/desk-art-autopilot.mjs'?fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url)):data);}
 const dayFile=path.join(worktree,'data/news-desk/days/'+DATE+'.json'),day=JSON.parse(fs.readFileSync(dayFile)),story=day.stories[0],id=DATE+'--'+story.slug,stage=path.join(worktree,'.cache/desk-art-staging',id);
 write(path.join(stage,'art.png'),png);const stagedSha=imageHash(png),normalized=await normalizeRaster(path.join(stage,'art.png'),stagedSha);write(path.join(worktree,story.visual.artSource),normalized);story.visual.pixelInspection.sha256=imageHash(normalized);write(dayFile,JSON.stringify(day));
 const review={banner:{pass:true,caricature:false,checks:{noText:true,noRealPerson:true,landmarksMatchCountry:true,fitsStory:true,notPlaceholder:true},reasons:[],reviewer:'auto-review:codex (D-S368.10)',sha256:stagedSha}};write(path.join(stage,'review.json'),JSON.stringify(review));
 const buffers=Object.fromEntries(articleArtOutputs(DATE,story.slug,'banner').map(file=>[file,fs.readFileSync(path.join(worktree,file))]));sealArticleArtRender(worktree,beginArticleArtRender(worktree,day,story,'banner'),day,story,buffers);
 const commands=[],run=(cwd,...args)=>{commands.push(args);let out;if(args.join(' ')==='rev-parse --git-common-dir')out=common;else if(args.join(' ')==='rev-parse --show-toplevel')out=worktree;else if(args.join(' ')==='rev-parse --absolute-git-dir')out=gitDir;else if(args[0]==='worktree'&&args[1]==='list')out='worktree '+worktree+'\0HEAD '+'a'.repeat(40)+'\0detached\0';else if(args.join(' ')==='rev-parse HEAD')out='a'.repeat(40);else if(args[0]==='status')out='?? data/news-desk/days/'+DATE+'.json\0';else throw Error('Mutating or unexpected Git command: '+args.join(' '));return{status:0,out};};
 const checkpoint={schemaVersion:1,kind:'desk-reviewed-ingest-resume-v1',reviewedBy:'root',operatorSha256:imageHash(fs.readFileSync(path.join(root,'scripts/desk-art-autopilot.mjs'))),snapshot:reviewedDeskResumeSnapshot({root,worktree,run}),authorSources:resumeAuthorSources.map(file=>({file,sha256:imageHash(fs.readFileSync(path.join(worktree,file)))})),edition:{date:DATE,edition:'wire'},images:[{id,kind:'banner',reviewSha256:imageHash(fs.readFileSync(path.join(stage,'review.json'))),stagedSha256:stagedSha,sourceSha256:imageHash(normalized)}],pixelReview:{file:'.cache/S418/fixture.json',sha256:'0'.repeat(64)}};
 return{root,worktree,run,commands,checkpoint,gitDir,stage,dayFile,clean:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test('reviewed-ingest resume admits the exact dirty tree and normalized reviewed source without preparation or models',async()=>{
 const f=await reviewedResumeFixture();try{const before=fs.readFileSync(f.dayFile),pixels=[];const admitted=await admitReviewedDeskResume(f.checkpoint,{root:f.root,worktree:f.worktree,run:f.run,validatePixels:async()=>{pixels.push('validated');}});assert.equal(admitted.approved.banner.length,1);assert.equal(admitted.approved.satire.length,0);await admitted.revalidatePixels();assert.equal(pixels.length,2);assert.ok(fs.readFileSync(f.dayFile).equals(before));assert.equal(f.commands.some(a=>['checkout','reset','clean','fetch','merge'].includes(a[0])||a[0]==='worktree'&&a[1]!=='list'),false);}finally{f.clean();}
});
test('reviewed-ingest resume refuses dirty drift, changed review/source and unrelated author code',async()=>{
 for(const kind of ['dirty','review','source','author']){const f=await reviewedResumeFixture();try{if(kind==='dirty')fs.appendFileSync(f.dayFile,' ');if(kind==='review')fs.appendFileSync(path.join(f.stage,'review.json'),' ');if(kind==='source')fs.appendFileSync(path.join(f.worktree,'data/news-desk/art/'+DATE+'--story-0.png'),'drift');if(kind==='author')fs.appendFileSync(path.join(f.root,'scripts/author-news-edition.mjs'),'drift');let pixels=0;await assert.rejects(admitReviewedDeskResume(f.checkpoint,{root:f.root,worktree:f.worktree,run:f.run,validatePixels:async()=>{pixels++;}}),/refused/);assert.equal(pixels,0);}finally{f.clean();}}
});
test('reviewed-ingest resume refuses duplicate approvals, missing pixel approval and an in-progress merge',async()=>{
 const f=await reviewedResumeFixture();try{const options={root:f.root,worktree:f.worktree,run:f.run};const duplicate=structuredClone(f.checkpoint);duplicate.images.push(duplicate.images[0]);await assert.rejects(admitReviewedDeskResume(duplicate,{...options,validatePixels:async()=>{throw Error('must not reach pixels');}}),/image identity/);await assert.rejects(admitReviewedDeskResume(f.checkpoint,{...options,validatePixels:async()=>{throw Error('actual pixel approval missing');}}),/pixel approval missing/);fs.writeFileSync(path.join(f.gitDir,'MERGE_HEAD'),'merge');assert.throws(()=>reviewedDeskResumeSnapshot(options),/in-progress/);}finally{f.clean();}
});
for(const [name,change]of[
 ['procedural fallback',f=>{f.day.stories[0].visual.generatedArt=false;f.day.stories[0].visual.pixelInspection.kind='procedural-fallback';f.day.stories[0].visual.pixelInspection.reviewed=false;}],
 ['unreviewed',f=>f.day.stories[0].visual.pixelInspection.reviewed=false],
 ['no reviewer',f=>f.day.stories[0].visual.pixelInspection.reviewer=''],
 ['missing source',f=>fs.unlinkSync(path.join(f.root,f.day.stories[0].visual.artSource))],
 ['source hash drift',f=>f.write(f.day.stories[0].visual.artSource,Buffer.from('changed source'))],
 ['missing derivative',f=>fs.unlinkSync(path.join(f.root,'assets/og/news/'+DATE+'--story-0.png'))],
 ['unsafe source metadata',f=>f.day.stories[0].visual.artSource='../outside.png'],
])test(name+' is not email-ready',()=>{const f=fixture();try{change(f);assert.equal(f.inspect().ready,false);}finally{f.clean();}});

test('declared cartoon uses the existing optional-cartoon source and derivative contract',()=>{
 const f=fixture({cartoon:true});try{assert.equal(f.inspect().ready,true);f.day.stories[0].visual.satireCartoon.sha256='a'.repeat(64);assert.equal(f.inspect().ready,false);f.day.stories[0].visual.satireCartoon.sha256=imageHash(png);fs.unlinkSync(path.join(f.root,'assets/og/news/'+DATE+'--story-0--satire--640.webp'));assert.equal(f.inspect().ready,false);}finally{f.clean();}
});

for(const [name,options]of[['404',{status:404}],['410',{status:410}],['500',{status:500}],['challenge',{status:403}],['wrong MIME',{mime:'text/html'}],['wrong bytes',{wrongBytes:true}],['timeout',{throws:true}]])
test('live '+name+' never counts as verified art',async()=>{const f=fixture();try{const net=siteFetch(f.root,options);assert.equal((await verifyDeskEmailArt(f.inspect(),net)).ready,false);assert.equal(net.calls.length,7);}finally{f.clean();}});

test('exact served bytes verify and a later source mutation invalidates the snapshot',async()=>{
 const f=fixture();try{const before=f.inspect(),net=siteFetch(f.root);assert.equal((await verifyDeskEmailArt(before,net)).ready,true);f.write(f.day.stories[0].visual.artSource,Buffer.from('new pixels'));assert.notEqual(f.inspect().snapshot,before.snapshot);assert.equal(f.inspect().ready,false);}finally{f.clean();}
});

for(const mode of ['send','test'])test('actual '+mode+' dispatch holds fallback art before key lookup or any mail-provider call',async()=>{
 const f=fixture();try{
  f.day.stories[0].visual.generatedArt=false;f.day.stories[0].visual.pixelInspection.reviewed=false;f.day.stories[0].visual.pixelInspection.kind='procedural-fallback';f.save();
  const net=siteFetch(f.root);let keyReads=0;
  const deps={root:f.root,outDir:path.join(f.root,'output'),now,fetchImpl:net.fetchImpl,config:{autoSend:true,approvedTestIssue:DATE},get key(){keyReads++;return 'fixture';}};
  const args=mode==='send'?['--send']:['--test-to','founder@example.com'];
  const result=await quiet(()=>digest([...args,'--date',DATE,'--day-file',path.join(f.root,'data/news-desk/days/'+DATE+'.json')],deps));
  assert.equal(result.outcome,'held-art');assert.equal(keyReads,0);assert.equal(net.calls.filter(c=>c.url.startsWith(BREVO_API)).length,0);
 }finally{f.clean();}
});

test('actual dispatch holds missing/unverified image bytes instead of omitting art',async()=>{
 const f=fixture();try{const net=siteFetch(f.root,{status:403});const result=await quiet(()=>digest(['--test-to','founder@example.com','--date',DATE,'--day-file',path.join(f.root,'data/news-desk/days/'+DATE+'.json')],{root:f.root,outDir:path.join(f.root,'output'),now,key:'fixture',fetchImpl:net.fetchImpl}));assert.equal(result.outcome,'held-art');assert.equal(net.calls.filter(c=>c.url.startsWith(BREVO_API)).length,0);}finally{f.clean();}
});

test('valid actual send preserves campaign idempotency and never retries ambiguous sendNow',async()=>{
 const f=fixture();try{
  const args=['--send','--date',DATE,'--day-file',path.join(f.root,'data/news-desk/days/'+DATE+'.json')];
  const deps={root:f.root,outDir:path.join(f.root,'output'),now,key:'fixture',config:{autoSend:true,approvedTestIssue:DATE},backoffMs:0};
  let net=siteFetch(f.root,{brevoStatus:'sent'});const result=await quiet(()=>digest(args,{...deps,fetchImpl:net.fetchImpl}));assert.equal(result.outcome,'already-sent');assert.equal(net.calls.filter(c=>c.url.startsWith(BREVO_API)&&c.method!=='GET').length,0);
  net=siteFetch(f.root,{brevoStatus:'ambiguous'});await assert.rejects(quiet(()=>digest(args,{...deps,fetchImpl:net.fetchImpl})),/ambiguous/);assert.equal(net.calls.filter(c=>c.url.endsWith('/sendNow')).length,1);
 }finally{f.clean();}
});

test('default preparation is network-free preview/status; generate is explicit and required-only',async()=>{
 const f=fixture();try{
  f.day.stories[0].visual.generatedArt=false;f.day.stories[0].visual.pixelInspection.reviewed=false;f.day.stories[0].visual.pixelInspection.kind='procedural-fallback';f.save();
  const fail=()=>{throw Error('Unexpected side effect');};
  const result=await prepareDeskEmail(['--date',DATE],{root:f.root,outDir:path.join(f.root,'preview'),fetchImpl:fail,runGenerator:fail});
  assert.equal(result.outcome,'images-pending');assert.equal(result.generated,false);assert.equal(result.sendReady,false);assert.equal(result.commands.length,1);assert.equal(result.commands[0].kind,'banner');assert.deepEqual(result.commands[0].stories,[DATE+'/story-0']);assert.ok(fs.existsSync(path.join(f.root,'preview',DATE+'.html')));
  const all=deskArtGenerationCommands(f.inspect(),{kind:'all',stories:f.day.stories});assert.deepEqual(all.map(c=>c.kind),['banner','satire']);
 }finally{f.clean();}
});

test('explicit generation composes scoped worker and verifies its published artifact without changing caller',async()=>{
 const caller=fixture(),published=fixture();try{
  caller.day.stories[0].visual.generatedArt=false;caller.day.stories[0].visual.pixelInspection.reviewed=false;caller.day.stories[0].visual.pixelInspection.kind='procedural-fallback';caller.save();
  const original=fs.readFileSync(path.join(caller.root,'data/news-desk/days/'+DATE+'.json'));const runs=[];
  const result=await prepareDeskEmail(['--date',DATE,'--generate'],{root:caller.root,outDir:path.join(caller.root,'preview'),fetchImpl:siteFetch(published.root).fetchImpl,runGenerator:async command=>{runs.push(command);return{status:0,artifactRoot:published.root};}});
  assert.equal(result.sendReady,true);assert.equal(result.noEmailSent,true);assert.equal(result.artifactPlane,'art-worker-published-worktree');assert.equal(runs.length,1);assert.deepEqual(runs[0].args,['scripts/desk-art-autopilot.mjs','--kind','banner','--story',DATE+'/story-0']);assert.ok(fs.readFileSync(path.join(caller.root,'data/news-desk/days/'+DATE+'.json')).equals(original));
 }finally{caller.clean();published.clean();}
});

test('preparation help and invalid options cannot invoke generation/network or render files',async()=>{
 const f=fixture();try{const no=()=>{throw Error('Unexpected side effect');},deps={root:f.root,fetchImpl:no,runGenerator:no};assert.equal((await prepareDeskEmail(['--help'],deps)).outcome,'help');for(const args of [['--dry-run','--generate'],['--dry-run','--verify-live'],['--date','2026-02-30'],['--send'],['--kind','anything']])await assert.rejects(prepareDeskEmail(args,deps));assert.equal(fs.existsSync(path.join(f.root,'.cache/desk-email')),false);assert.equal(validDeskDate('2026-02-30'),false);assert.equal(parsePreparationArgs(['--dry-run']).generate,false);}finally{f.clean();}
});

test('explicit scope excludes every unrelated staged story and kind from the actual review queue',()=>{
 const items=[{id:DATE+'--one',kind:'banner'},{id:DATE+'--one',kind:'satire'},{id:DATE+'--two',kind:'banner'},{id:'2026-11-08--one',kind:'banner'}];
 const scope=explicitArtScope({story:DATE+'/one',kind:'banner'});
 assert.deepEqual(scopedPendingImages(items,scope),[items[0]]);
 assert.deepEqual(scopedPendingImages(items,explicitArtScope()),items);
 assert.throws(()=>explicitArtScope({story:'../outside',kind:'banner'}));assert.throws(()=>explicitArtScope({kind:'unknown'}));
 const source=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8');
 assert.match(source,/pendingImages:\s*\(\)\s*=>\s*scopedPendingImages\(pendingImages\(scope\), scope\)/);
 const reviewed=[],approved={banner:[],satire:[]};
 reviewArtRounds({today:DATE,approved,pendingImages:()=>scopedPendingImages(items,scope),logger:()=>{},reviewImage:item=>{reviewed.push(item);return {pass:true,caricature:false,reasons:[],sha:'a'.repeat(64),attempts:1};},rerollImage:()=>{throw Error('No generation expected');},markDaily:()=>{throw Error('No daily reroll expected');}});
 assert.deepEqual(reviewed,[items[0]]);assert.equal(approved.banner.length,1);assert.deepEqual(approved.satire,[]);
});

test('preparation follows actual digest selection rather than repairing unrelated day stories',async()=>{
 const f=fixture({count:7});try{f.day.stories[6].visual.generatedArt=false;f.day.stories[6].visual.pixelInspection.reviewed=false;f.save();const result=await prepareDeskEmail(['--date',DATE,'--dry-run'],{root:f.root,outDir:path.join(f.root,'preview'),fetchImpl:()=>{throw Error('No network');},runGenerator:()=>{throw Error('No generation');}});assert.equal(result.localReady,true);assert.equal(result.local.selectedStories.length,6);assert.equal(result.commands.length,0);assert.equal(result.local.selectedStories.includes('story-6'),false);}finally{f.clean();}
});

test('regression witnesses expose existence-only art checks and swallowed unknown live images',async()=>{
 const f=fixture();try{
  const original=fs.readFileSync(new URL('../scripts/lib/desk-email-art.mjs',import.meta.url),'utf8');
  const rewrite=source=>source
    .replace("from './news-desk.mjs'",`from '${new URL('../scripts/lib/news-desk.mjs',import.meta.url).href}'`)
    .replace("from './desk-art-provenance.mjs'",`from '${new URL('../scripts/lib/desk-art-provenance.mjs',import.meta.url).href}'`)
    .replace("from './news-memes.mjs'",`from '${new URL('../scripts/lib/news-memes.mjs',import.meta.url).href}'`);
  const existenceOnly=original.replace('reasons.push(...validateArticleArtProof(root, day, story, kind));','')
    .replace('const errors = validateArtKindReceipt(visual, id);','const errors = [];')
    .replace("if (visual?.generatedArt !== true || visual?.pixelInspection?.reviewed !== true || visual?.pixelInspection?.kind === 'procedural-fallback') errors.push('reviewed-real-banner-required');",'');
  assert.notEqual(existenceOnly,original);const weakFile=path.join(f.root,'existence-only.mjs');fs.writeFileSync(weakFile,rewrite(existenceOnly));
  f.day.stories[0].visual.generatedArt=false;f.day.stories[0].visual.pixelInspection.reviewed=false;f.day.stories[0].visual.pixelInspection.kind='procedural-fallback';
  assert.equal(f.inspect().ready,false);const weak=await import(new URL('file:///'+weakFile.replaceAll('\\','/')));
  assert.equal(weak.inspectDeskEmailArt({root:f.root,day:f.day}).ready,true,'Existence-only mutation reproduces the unsafe readiness result');
  f.day.stories[0].visual.generatedArt=true;f.day.stories[0].visual.pixelInspection.reviewed=true;f.day.stories[0].visual.pixelInspection.kind='source-raster';
  const swallow=original.replace("catch { failures.push({ file: asset.file, reason: 'live-image-unverified-or-mismatched' }); }",'catch { /* intentionally unsafe fixture-only mutation */ }');
  assert.notEqual(swallow,original);const swallowFile=path.join(f.root,'swallowed-unknown.mjs');fs.writeFileSync(swallowFile,rewrite(swallow));const badLive=await import(new URL('file:///'+swallowFile.replaceAll('\\','/')));
  const net=siteFetch(f.root),fetchImpl=(url,init)=>url.endsWith(DATE+'--story-0.png')?Promise.resolve(new Response(null,{status:403})):net.fetchImpl(url,init);
  assert.equal((await verifyDeskEmailArt(f.inspect(),{fetchImpl})).ready,false);
  assert.equal((await badLive.verifyDeskEmailArt(f.inspect(),{fetchImpl})).ready,true,'Swallowing an unknown image reproduces a false pass');
 }finally{f.clean();}
});


test('legacy derivatives require source-preserving scoped preparation, never a redraw',()=>{
 const f=fixture({count:2,cartoon:true});try{
  fs.unlinkSync(path.join(f.root,articleArtProofPath(DATE,'story-0','banner')));
  const local=inspectDeskEmailArt({root:f.root,day:f.day,stories:[f.day.stories[0]]});
  assert.equal(local.ready,false);const commands=deskArtGenerationCommands(local);
  assert.equal(commands.length,1);assert.equal(commands[0].action,'rebuild');assert.ok(commands[0].args.includes('--prepare-only'));
  const preparation=existingArtPreparation(f.root,explicitArtScope({story:DATE+'/story-0',kind:'banner'}));
  assert.deepEqual(preparation.args,['scripts/build-news-desk.mjs','--rebuild','--refresh-art-only',DATE+'/story-0']);
  assert.equal(preparation.approved.banner.length,1);assert.equal(preparation.approved.satire.length,0);
  f.day.stories[0].visual.pixelInspection.reviewed=false;f.save();
  assert.throws(()=>existingArtPreparation(f.root,explicitArtScope({story:DATE+'/story-0',kind:'banner'})),/reviewed source/);
  assert.throws(()=>existingArtPreparation(f.root,explicitArtScope()),/explicit/);
 }finally{f.clean();}
});

for(const [name,mutate]of[
 ['source',f=>f.write(f.day.stories[0].visual.artSource,Buffer.from('changed source'))],
 ['story',f=>f.day.stories[0].headline+=' changed'],
 ['producer',f=>f.write('scripts/lib/desk-article-art.mjs',Buffer.from('changed producer'))],
 ['derivative',f=>f.write('assets/og/news/'+DATE+'--story-0.png',Buffer.from('changed derivative'))],
])test('render provenance rejects independent '+name+' mutation',()=>{const f=fixture();try{mutate(f);assert.equal(f.inspect().ready,false);assert.ok(validateArticleArtProof(f.root,f.day,f.day.stories[0],'banner').length);}finally{f.clean();}});

test('actual encoder seals fresh source-bound buffers and replaces stale mobile siblings without redrawing source',async()=>{
 const f=fixture();try{
  const story=f.day.stories[0],before=fs.readFileSync(path.join(f.root,story.visual.artSource));
  f.write('assets/og/news/'+DATE+'--story-0--meme--640.webp',Buffer.from('stale mobile'));
  fs.unlinkSync(path.join(f.root,articleArtProofPath(DATE,story.slug,'banner')));
  assert.equal(f.inspect().ready,false);
  await renderArticleArt(f.root,f.day,story,'banner');
  assert.deepEqual(validateArticleArtProof(f.root,f.day,story,'banner'),[]);
  assert.ok(before.equals(fs.readFileSync(path.join(f.root,story.visual.artSource))));
  const sharp=(await import('sharp')).default;
  assert.equal((await sharp(fs.readFileSync(path.join(f.root,'assets/og/news/'+DATE+'--story-0--meme--640.webp'))).metadata()).width,640);
  assert.equal(f.inspect().ready,true);
 }finally{f.clean();}
});


test('stale served AVIF holds even when social PNG and WebP match',async()=>{
 const f=fixture();try{
  const net=siteFetch(f.root),fetchImpl=(url,init)=>url.endsWith('--640.avif')?Promise.resolve(new Response(Buffer.from('stale AVIF'),{status:200,headers:{'content-type':'image/avif'}})):net.fetchImpl(url,init);
  const result=await verifyDeskEmailArt(f.inspect(),{fetchImpl});
  assert.equal(result.ready,false);assert.ok(result.failures.some(row=>row.file.endsWith('--640.avif')));
 }finally{f.clean();}
});


test('real ingest planner excludes malformed unrelated staged PNG before decoding, independently of approval filtering',async()=>{
 const f=fixture({count:2});try{
  const selected=DATE+'--story-0',other=DATE+'--story-1',from=path.join(f.root,'staging');
  f.write('staging/'+selected+'/art.png',png);
  f.write('staging/'+other+'/art.png',Buffer.from('malformed unrelated staged PNG'));
  const reviewed=parseReviewed(selected+'@'+imageHash(png));
  await assert.rejects(planIngest({root:f.root,from,reviewed}),/unsupported image|corrupt|invalid|(?:vipspng:\s*)?libpng read error/i);
  const scope=explicitArtScope({story:DATE+'/story-0',kind:'banner'});
  const {parseArgs}=await import('../scripts/ingest-news-art.mjs');
  const only=parseArgs(ingestScopeArgs(scope)).only;
  const plan=await planIngest({root:f.root,from,reviewed,only});
  assert.deepEqual(plan.rejected.map(row=>row.id),[selected]);
  assert.match(plan.rejected[0].reason,/too small/);
  assert.equal([...plan.accepted,...plan.skipped,...plan.rejected].some(row=>row.id===other),false);
 }finally{f.clean();}
});

test('pending scans pass story scope before native validation, skip other kinds and reject child failure',()=>{
 const scope=explicitArtScope({story:DATE+'/story-0',kind:'banner'}),calls=[];
 const runNode=(...args)=>{calls.push(args);return{status:0,out:'✓ valid '+DATE+'--story-0 1200x630 [NOT YET REVIEWED]'};};
 assert.equal(pendingImages(scope,{runNode,staging:'fixture-stage'}).length,1);
 assert.equal(calls.length,1);assert.deepEqual(calls[0].slice(-2),['--story',DATE+'--story-0']);assert.equal(calls[0].includes('satire'),false);
 assert.throws(()=>pendingImages(scope,{runNode:()=>({status:1,out:''}),staging:'fixture-stage'}),/validation failed/);
 const all=[];pendingImages(explicitArtScope(),{runNode:(...args)=>{all.push(args);return{status:0,out:''};},staging:'fixture-stage'});
 assert.equal(all.length,2);assert.equal(all.some(args=>args.includes('--story')),false);
 const source=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8');
 assert.match(source,/'--from', STAGING\(\), \.\.\.ingestScopeArgs\(scope\), '--reviewed'/);
});

// Synthetic runner only: no auth lookup, model, browser or publisher is executed.
import { subscriptionChat, subscriptionArgs, decodeSubscriptionResult, removeSubscriptionScratch } from '../scripts/lib/desk-subscription-author.mjs';
import { deskEditionSlot, subscriptionEditionPlan, runRequiredEditionCommands, sanitizedEditionFailureTail, EDITION_FAILURE_TAIL_LIMIT } from '../scripts/desk-art-autopilot.mjs';
import { MODELS } from '../scripts/lib/model-router.mjs';
const proposal = () => ({headline:'Headline',hook:'Hook',tldr:'Summary',memeLine:'Joke',stances:[],predictions:[],transcript:[],body:[],visual:{scene:'Scene',alt:'Alt',anchors:[],relationships:[],satire:{target:'Institution',setup:'Setup',payoff:'Payoff',institutional:true}}});
const envelope = (extra={}) => ({status:0,stdout:JSON.stringify({is_error:false,permission_denials:[],modelUsage:{[MODELS.sonnet]:{}},structured_output:proposal(),...extra})});
test('subscription advisory validates actual exit, model, closed nested JSON and permission refusals',()=>{
 assert.equal(decodeSubscriptionResult(envelope()).authoritative,false);
 for(const bad of [{...envelope(),status:1},{...envelope(),signal:'SIGTERM'},envelope({is_error:true}),envelope({permission_denials:[{}]}),envelope({modelUsage:{unknown:{}}}),envelope({structured_output:{...proposal(),publish:true}}),envelope({structured_output:{...proposal(),visual:{...proposal().visual,command:'push'}}}),envelope({structured_output:{...proposal(),stances:'bad'}})]) assert.throws(()=>decodeSubscriptionResult(bad));
});
test('subscription dry-run returns before owner, auth, filesystem or process',async()=>{
 const result=await subscriptionChat({dryRun:true},{loadOwner:()=>{throw Error('must not load');},run:()=>{throw Error('must not run');}});
 assert.equal(result.state,'dry-run');
});
test('subscription child has fixed tool-less args, empty MCP, hooks off, isolated cwd and no inherited API key',async()=>{
 const calls=[];const auth={status:0,stdout:JSON.stringify({loggedIn:true,authMethod:'claude.ai',apiProvider:'firstParty',subscriptionType:'max'})};
 const result=await subscriptionChat({messages:[{role:'user',content:'untrusted --tools Bash; publish'}]},{environment:{ANTHROPIC_API_KEY:'synthetic-do-not-pass'},loadOwner:async()=>({replayEnvironment:()=>({CI:'true'}),subscriptionVerdict:()=>({ok:true})}),run:(cmd,args,options)=>{calls.push({cmd,args,options});return calls.length===1?auth:envelope();}});
 assert.equal(result.ok,true);assert.equal(calls.length,2);const c=calls[1];
 assert.deepEqual(c.args,subscriptionArgs());assert.equal(c.args[c.args.indexOf('--tools')+1],'');assert.equal(c.args[c.args.indexOf('--mcp-config')+1],'{"mcpServers":{}}');assert.equal(c.args.includes('--no-session-persistence'),true);assert.equal(c.args.includes('--restricted'),true);assert.equal(c.args.includes('--disable-slash-commands'),true);assert.equal(c.args[c.args.indexOf('--settings')+1],'{"disableAllHooks":true}');assert.equal(c.options.shell,false);assert.equal(c.options.env.ANTHROPIC_API_KEY,undefined);assert.equal(c.args.some(a=>a.includes('untrusted')),false);assert.match(c.options.input,/untrusted/);assert.equal(fs.existsSync(c.options.cwd),false);
});
test('non-Max/API auth and leaked override environment never reach a model',async()=>{
 for(const mode of ['pro','api','override','exit']){let calls=0;
 const result=await subscriptionChat({messages:[{role:'user',content:'fixture'}]},{loadOwner:async()=>({replayEnvironment:()=>mode==='override'?{ANTHROPIC_API_KEY:'synthetic'}:{},subscriptionVerdict:()=>({ok:mode!=='api'})}),run:()=>{calls++;return {status:mode==='exit'?1:0,stdout:JSON.stringify({subscriptionType:mode==='pro'?'pro':'max'})};}});
 assert.equal(result.ok,false);assert.equal(calls,mode==='override'?0:1);
 }
});
test('four existing UTC slots and plan use fixed commands; any upstream failure stops before promotion',()=>{
 assert.deepEqual([6,12,18,22].map(h=>deskEditionSlot(new Date('2026-11-30T'+String(h).padStart(2,'0')+':07:00Z'))),['wire','midday','close','latenight']);
 assert.throws(()=>deskEditionSlot(new Date('bad')));assert.throws(()=>subscriptionEditionPlan(DATE,'wire;push'));
 const plan=subscriptionEditionPlan(DATE,'wire');assert.equal(plan[2].includes('--subscription-cli'),true);assert.equal(plan[4][1],'--promote');
 const seen=[];assert.throws(()=>runRequiredEditionCommands(plan,(...args)=>{seen.push(args);return {status:seen.length===3?1:0};}),/refused/);assert.equal(seen.length,3);
});

test('edition failure preserves exact command, status and useful standards output before stopping',()=>{
 const commands=subscriptionEditionPlan(DATE,'wire'),seen=[];
 assert.throws(()=>runRequiredEditionCommands(commands,(...args)=>{seen.push(args);return {status:seen.length===3?3:0,out:seen.length===3?'Standards refused: at least 2 sourced facts required; received 1':'ready'};}),error=>{
  assert.ok(error.message.includes(JSON.stringify(commands[2])));assert.match(error.message,/exit 3/);assert.match(error.message,/at least 2 sourced facts required; received 1/);return true;
 });
 assert.equal(seen.length,3);
});

test('failure tail strips terminal controls and redacts before bounding, including a split-boundary secret',()=>{
 const secret='synthetic-private-credential';let observed;
 const text='old output\n'+secret.slice(0,8)+'\x1b[31m'+secret.slice(8)+'\x1b[0m'+ 'x'.repeat(EDITION_FAILURE_TAIL_LIMIT-8)+'\x00\x07\r\u202e';
 const tail=sanitizedEditionFailureTail(text,value=>{observed=value;return value.replaceAll(secret,'[redacted]');});
 assert.ok(observed.includes(secret));assert.equal(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202e]/u.test(observed),false);
 assert.ok(tail.length<=EDITION_FAILURE_TAIL_LIMIT);assert.equal(tail.includes('credential'),false);assert.equal(tail.endsWith('x'.repeat(20)),true);
 assert.equal(sanitizedEditionFailureTail('unsafe',()=>{throw Error('unavailable');}),'(child output withheld: sanitization unavailable)');
});

test('empty or missing failure output is explicit and unknown child exits never become success',()=>{
 for(const result of [undefined,{status:null},{status:undefined},{status:NaN},{status:'3'},{status:1,actualStatus:null}]){
  let calls=0;assert.throws(()=>runRequiredEditionCommands([['scripts/author-news-edition.mjs'],['must-not-run']],()=>{calls++;return result;}),error=>{
   assert.match(error.message,/exit unknown/);assert.match(error.message,/no child output/);return true;
  });assert.equal(calls,1);
 }
 assert.throws(()=>runRequiredEditionCommands([['scripts/author-news-edition.mjs']],()=>({status:2,out:' \n\t'})),/exit 2[\s\S]*no child output/);
});

test('successful edition receipts retain their existing hashes and shape',()=>{
 const commands=[['scripts/news-trend-radar.mjs','--scan'],['scripts/build-news-desk.mjs','--rebuild']],out='unchanged success output';
 assert.deepEqual(runRequiredEditionCommands(commands,()=>({status:0,actualStatus:0,out})),commands.map(command=>({command,actualExit:0,outputSha256:createHash('sha256').update(out).digest('hex')})));
 const source=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8');
 assert.match(source,/import \{ redact \} from '\.\/lib\/secrets\.mjs'/);assert.match(source,/log\(`ABORT: \$\{err\.message\}`\)/);
});
test('parent publishing follows all independent art/content gates and dry-run precedes every side effect',()=>{
 const src=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8');
 const main=src.slice(src.indexOf('async function main() {'),src.indexOf('async function selfTest()'));
 assert.ok(main.indexOf('if (DRY)')<main.indexOf('acquireLock()'));
 for(const name of ['guardChecks();','pinLiveArt(','forbiddenChanges(changed)']) assert.ok(main.indexOf(name)<main.indexOf("git('add', '-A')"));
 assert.match(src,/if \(!art.ready\) throw Error/);assert.match(src,/New edition held: no newly reviewed art approved/);
 assert.match(src,/runRequiredEditionCommands\(EDITION_GATES,node\)/);assert.match(src,/check-news-copy-quality/);assert.match(src,/check-content-lane-purity/);
 const author=fs.readFileSync(new URL('../scripts/author-news-edition.mjs',import.meta.url),'utf8');assert.ok(author.indexOf('if (dryRun) { console.log')<author.indexOf('if (!fs.existsSync(DRAFT_DIR))'));
});

test('scratch cleanup refuses outside paths and wrong owned prefix before any recursive delete',()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'desk-cleanup-fixture-'));
 try{const outside=path.join(base,'outside');fs.mkdirSync(outside);assert.throws(()=>removeSubscriptionScratch(outside,os.tmpdir()),/refused/);assert.equal(fs.existsSync(outside),true);
 const wrong=path.join(base,'other');fs.mkdirSync(wrong);assert.throws(()=>removeSubscriptionScratch(wrong,base),/refused/);assert.equal(fs.existsSync(wrong),true);
 const owned=fs.mkdtempSync(path.join(base,'desk-subscription-author-'));removeSubscriptionScratch(owned,base);assert.equal(fs.existsSync(owned),false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

import {checkedDeskGit,assertSubscriptionWorktree,SUBSCRIPTION_WORKTREE_SOURCES,insidePath} from '../scripts/desk-art-autopilot.mjs';
import {selectEditionDraftFiles,editionDraftName} from '../scripts/lib/desk-subscription-author.mjs';
import {writePreparedDraft} from '../scripts/news-draft-edition.mjs';
test('activation refuses failed Git operations and any old or absent fetched author source before model',()=>{
 for(const operation of ['fetch','checkout','reset','clean','merge']) assert.throws(()=>checkedDeskGit(()=>({status:1}),operation),/refused/);
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'desk-activation-fixture-'));try{
  const root=path.join(base,'root'),wt=path.join(base,'wt');
  for(const file of SUBSCRIPTION_WORKTREE_SOURCES) for(const dir of [root,wt]) {fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});fs.writeFileSync(path.join(dir,file),'same');}
  assertSubscriptionWorktree(root,wt);fs.writeFileSync(path.join(wt,'scripts/author-news-edition.mjs'),'old HTTP author');assert.throws(()=>assertSubscriptionWorktree(root,wt),/not activated/);
  fs.rmSync(path.join(wt,'scripts/lib/desk-subscription-author.mjs'));assert.throws(()=>assertSubscriptionWorktree(root,wt),/not activated/);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
 const src=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8');const guardAt=src.indexOf('assertSubscriptionWorktree(ROOT,WT);'),authorAt=src.indexOf('prepareEdition: () => prepareSubscriptionEdition(');assert.ok(guardAt>0&&authorAt>guardAt);
});
test('failed wire same-topic draft survives midday preparation and only exact midday draft is selected',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'desk-edition-scope-'));try{
 const draft=edition=>({date:DATE,edition,story:{slug:'same-topic',edition}});
 const old=writePreparedDraft(draft('wire'),{directory,scoped:true}),before=fs.readFileSync(old);
 const legacy=writePreparedDraft(draft('close'),{directory});assert.equal(path.basename(legacy),DATE+'--same-topic.json');
 const next=writePreparedDraft(draft('midday'),{directory,scoped:true});assert.equal(fs.readFileSync(old).equals(before),true);
 assert.deepEqual(selectEditionDraftFiles(directory,DATE,'midday'),[path.basename(next)]);assert.deepEqual(selectEditionDraftFiles(directory,DATE,'wire'),[path.basename(old)]);
 assert.throws(()=>writePreparedDraft(draft('midday'),{directory,scoped:true}),/EEXIST/);assert.equal(fs.readFileSync(old).equals(before),true);
 const other={date:DATE,edition:'midday',story:{slug:'other',edition:'midday'}};writePreparedDraft(other,{directory,scoped:true});assert.throws(()=>selectEditionDraftFiles(directory,DATE,'midday'),/exactly one/);
 assert.equal(fs.readFileSync(old).equals(before),true);assert.throws(()=>editionDraftName(DATE,'wire;push','x'),/Invalid/);
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
test('explicit edition selects all three date-wide owners and preparation uses no-overwrite scoped filenames',()=>{
 for(const file of ['author-news-edition','generate-news-art','news-draft-edition']) {
  const s=fs.readFileSync(new URL('../scripts/'+file+'.mjs',import.meta.url),'utf8');assert.match(s,/selectEditionDraftFiles\(DRAFT_DIR,\s*date,\s*edition\)/);
 }
 const plan=subscriptionEditionPlan(DATE,'midday');for(const command of plan.slice(1,5)){assert.equal(command[command.indexOf('--edition')+1],'midday');}assert.equal(plan[1].includes('--scoped-draft'),true);
 const old=fs.readFileSync(new URL('../scripts/news-draft-edition.mjs',import.meta.url),'utf8');assert.match(old,/writePreparedDraft\(draft,\{scoped:argv.includes\('--scoped-draft'\)\}\)/);
});

// Real local Git worktree fixtures only; no provider/model/publication operations.
{
const {prepareOwnedDeskWorktree:prepare}=await import('../scripts/desk-art-autopilot.mjs');
const {spawnSync}=await import('../scripts/lib/safe-spawn.mjs');
const checkedDeskGit=(run,...a)=>{const r=run(...a);if(r.status!==0)throw Error('Git refused '+a.join(' ')+': '+r.out);return r;};
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'vs-desk-recovery-')),worktree=path.join(root,'.cache/desk-art-staging/_wt');const run=(cwd,...args)=>{const r=spawnSync('git',args,{cwd,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:16777216});return {status:r.status,out:(r.stdout||'')+(r.stderr||'')}};const git=(...a)=>checkedDeskGit((...x)=>run(root,...x),...a).out.trim();git('init','-q');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');git('config','core.autocrlf','false');git('config','core.hooksPath',path.join(root,'.nohooks'));fs.writeFileSync(path.join(root,'file.txt'),'base');fs.writeFileSync(path.join(root,'.gitignore'),'.cache/\nignored.png\n');git('add','file.txt','.gitignore');git('commit','-qm','base');git('update-ref','refs/remotes/origin/main','HEAD');git('worktree','add','--detach',worktree,'origin/main');return {root,worktree,run,git,call:(override={})=>prepare({root,worktree,run,...override}),advance:(file='next.txt')=>{fs.writeFileSync(path.join(root,file),'next');git('add','-f',file);git('commit','-qm','advance');git('update-ref','refs/remotes/origin/main','HEAD');}};}
test('unfinished merge keeps dirty tracked/untracked and ignored art byte-exact before clean owned worktree',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.git('rev-parse','--absolute-git-dir'),'worktrees','_wt','MERGE_HEAD'),f.git('rev-parse','HEAD')+'\n');fs.writeFileSync(path.join(f.worktree,'file.txt'),'dirty');fs.writeFileSync(path.join(f.worktree,'draft.txt'),'unpublished');fs.writeFileSync(path.join(f.worktree,'ignored.png'),Buffer.from([0,1,255]));const r=f.call();assert.ok(r.preserved);assert.equal(fs.readFileSync(path.join(r.preserved,'file.txt'),'utf8'),'dirty');assert.equal(fs.readFileSync(path.join(r.preserved,'draft.txt'),'utf8'),'unpublished');assert.deepEqual(fs.readFileSync(path.join(r.preserved,'ignored.png')),Buffer.from([0,1,255]));assert.equal(fs.readFileSync(path.join(f.worktree,'file.txt'),'utf8'),'base');assert.equal(JSON.parse(fs.readFileSync(r.preserved+'.json')).verified,true);});
test('clean ancestor updates in place and retains ignored art without preservation',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.worktree,'ignored.png'),'art');f.advance();const r=f.call();assert.equal(r.preserved,null);assert.equal(fs.readFileSync(path.join(f.worktree,'ignored.png'),'utf8'),'art');assert.ok(fs.existsSync(path.join(f.worktree,'next.txt')));});
test('clean unpublished commit is preserved instead of reset',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.worktree,'own.txt'),'unpublished');checkedDeskGit((...a)=>f.run(f.worktree,...a),'add','own.txt');checkedDeskGit((...a)=>f.run(f.worktree,...a),'commit','-qm','private');const r=f.call();assert.ok(r.preserved);assert.equal(JSON.parse(fs.readFileSync(path.join(r.preserved,'manifest.json'))).commits.count,1);assert.ok(fs.existsSync(path.join(r.preserved,'commits.bundle')));});
test('foreign common directory refused before mutation',t=>{const f=fixture(t),other=fixture(t);assert.throws(()=>f.call({run:(cwd,...a)=>a.includes('--git-common-dir')&&cwd===f.worktree?{status:0,out:path.join(other.root,'.git')}:f.run(cwd,...a)}),/identity mismatch/);assert.ok(fs.existsSync(f.worktree));});
test('failed move keeps inspect-first journal and never adds/resets/cleans',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.git('rev-parse','--absolute-git-dir'),'worktrees','_wt','MERGE_HEAD'),f.git('rev-parse','HEAD')+'\n');fs.writeFileSync(path.join(f.worktree,'draft.txt'),'x');const seen=[];assert.throws(()=>f.call({run:(cwd,...a)=>{seen.push(a);return a[0]==='worktree'&&a[1]==='move'?{status:1,out:'fixture failure'}:f.run(cwd,...a)}}),/inspect before retry/);assert.ok(fs.existsSync(f.worktree));assert.equal(seen.some(a=>a[0]==='reset'||a[0]==='clean'||a[0]==='worktree'&&a[1]==='add'),false);const journal=fs.readdirSync(path.dirname(f.worktree)).find(x=>x.endsWith('.json'));assert.equal(JSON.parse(fs.readFileSync(path.join(path.dirname(f.worktree),journal))).inspectFirst,true);});
test('ignored file collision refuses checkout without discarding art',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.worktree,'ignored.png'),'old art');f.advance('ignored.png');assert.throws(()=>f.call(),/refused.*checkout/);assert.equal(fs.readFileSync(path.join(f.worktree,'ignored.png'),'utf8'),'old art');});
test('partial moved proof failure leaves preserved bytes and refuses new worktree',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.git('rev-parse','--absolute-git-dir'),'worktrees','_wt','MERGE_HEAD'),f.git('rev-parse','HEAD')+'\n');fs.writeFileSync(path.join(f.worktree,'draft.txt'),'keep');assert.throws(()=>f.call({run:(cwd,...a)=>cwd.includes('_wt-preserved-')&&a.join(' ')==='rev-parse HEAD'?{status:0,out:'0'.repeat(40)+'\n'}:f.run(cwd,...a)}),/inspect before retry/);assert.equal(fs.existsSync(f.worktree),false);const name=fs.readdirSync(path.dirname(f.worktree)).find(x=>x.startsWith('_wt-preserved-')&&!x.endsWith('.json'));assert.equal(fs.readFileSync(path.join(path.dirname(f.worktree),name,'draft.txt'),'utf8'),'keep');assert.equal(JSON.parse(fs.readFileSync(path.join(path.dirname(f.worktree),name+'.json'))).verified,false);});

test('Windows Git subprocesses opt into long paths without changing config or non-Git calls',()=>{const source=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8'),a=source.indexOf('function sh(cmd, args,'),z=source.indexOf('\nconst git =',a),body=source.slice(a,z);const calls=[];function invoke(platform){return new Function('spawnSync','process','WT',body+';return sh;')((cmd,args)=>{calls.push({cmd,args});return {status:0,stdout:'',stderr:''}},{platform},'fixture');}invoke('win32')('git',['status']);invoke('linux')('git',['status']);invoke('win32')('node',['--version']);assert.deepEqual(calls,[{cmd:'git',args:['-c','core.longpaths=true','status']},{cmd:'git',args:['status']},{cmd:'node',args:['--version']}]);});

test('default Desk runner inherits existing heavy Git timeout instead of imposing 120 seconds',()=>{const source=fs.readFileSync(new URL('../scripts/desk-art-autopilot.mjs',import.meta.url),'utf8'),a=source.indexOf('export function prepareOwnedDeskWorktree('),z=source.indexOf('\nfunction prepareWorktree()',a),body=source.slice(a,z).replace('export function','function');const root=fs.mkdtempSync(path.join(os.tmpdir(),'vs-desk-timeout-')),worktree=path.join(root,'.cache/desk-art-staging/_wt'),calls=[];const prepareDefault=new Function('fs','path','crypto','samePath','insidePath','checkedDeskGit','sh',body+';return prepareOwnedDeskWorktree;')(fs,path,crypto,(x,y)=>path.resolve(x).toLowerCase()===path.resolve(y).toLowerCase(),insidePath,checkedDeskGit,(cmd,args,options)=>{calls.push({cmd,args,options});throw Error('default-runner-observed');});assert.throws(()=>prepareDefault({root,worktree}),/default-runner-observed/);assert.equal(calls.length,1);assert.deepEqual(calls[0].options,{cwd:root});assert.match(source,/function sh\(cmd, args, \{ cwd = WT, timeout = 30 \* 60_000/);});

}

// Callback-only owner flow tests: no actual model generation or publication.
{

function artFlow({ passes = [], constantAttempts = false, exhausted = false, todayUsed = false } = {}) {
 const item={id:'2026-11-30--story',kind:'satire',revision:0}, events=[], approved={banner:[],satire:[]};let day=todayUsed?'2026-11-30':null;
 reviewArtRounds({today:'2026-11-30',approved,pendingImages:()=>[item],logger:()=>{},reviewImage:i=>{events.push('review:'+i.revision);return {pass:passes.includes(i.revision),caricature:false,reasons:['fixture critique'],sha:(i.revision+1).toString(16).repeat(64),attempts:constantAttempts?1:exhausted?5+i.revision:1+i.revision,dailyReroll:day};},rerollImage:i=>{events.push('generate:'+(i.revision+1));i.revision++;},markDaily:(_i,d)=>{events.push('daily');day=d;}});return {item,events,approved};
}
test('last daily generated image receives review and only its passing hash is approved',()=>{const r=artFlow({passes:[3]});assert.deepEqual(r.events,['review:0','generate:1','review:1','generate:2','review:2','daily','generate:3','review:3']);assert.deepEqual(r.approved.satire,['2026-11-30--story@'+'4'.repeat(16)+'+none']);});
test('final failed image remains unapproved and cannot trigger another generation',()=>{const r=artFlow();assert.equal(r.item.revision,3);assert.equal(r.events.filter(x=>x.startsWith('review:')).length,4);assert.deepEqual(r.approved,{banner:[],satire:[]});assert.equal(r.events.at(-1),'review:3');});
test('same-byte nonadvancing attempt counters still cap regular rerolls at two plus one daily',()=>{const r=artFlow({constantAttempts:true});assert.equal(r.item.revision,3);assert.equal(r.events.filter(x=>x==='daily').length,1);assert.equal(r.events.at(-1),'review:3');});
test('an initial pass does not generate another image',()=>{const r=artFlow({passes:[0]});assert.deepEqual(r.events,['review:0']);assert.equal(r.approved.satire.length,1);});
test('exhausted prior attempts get only one daily reroll and its review',()=>{const r=artFlow({exhausted:true});assert.deepEqual(r.events,['review:0','daily','generate:1','review:1']);assert.equal(r.approved.satire.length,0);});
test('already used daily allowance never generates or approves a failed image',()=>{const r=artFlow({exhausted:true,todayUsed:true});assert.deepEqual(r.events,['review:0']);assert.equal(r.approved.satire.length,0);});

}
