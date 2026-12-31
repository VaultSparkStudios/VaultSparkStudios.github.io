import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{spawnSync}from'node:child_process';
import vm from'node:vm';
import{promisify as installTestPromisify}from'node:util';
import{execFile as installTestExecFileCallback}from'../scripts/lib/safe-spawn.mjs';
const installTestExecFile=installTestPromisify(installTestExecFileCallback);
import{digest,canonical,need}from'../scripts/lib/current-stage-install-contract.mjs';
import{workloadObservations,workerReadWindow,readWorkerEnvelope}from'../scripts/lib/current-stage-install-readback.mjs';
import{CURRENT_PRESERVATION_SCOPE,validateCurrentPreservationProjection}from'../scripts/lib/current-stage-admission.mjs';
test('actual read-only SSH bootstrap preserves binary stdin for the bounded Python payload',()=>{
 const source=fs.readFileSync(new URL('../scripts/lib/current-stage-install-readback.mjs',import.meta.url),'utf8');
 const literal=/const command=("(?:\\.|[^"\\])*");/.exec(source);assert.ok(literal,'fixed command found');
 const command=JSON.parse(literal[1]),prefix="python3 -B -c '";assert.ok(command.startsWith(prefix)&&command.endsWith("'"));
 const payload=Buffer.from("import sys,json\nb=sys.stdin.buffer.read(65537)\nassert len(b)<=65536\nprint(json.dumps(json.loads(b)))\n");
 const request={action:'read-only-fixture',value:'Δ'};
 const r=spawnSync('python',['-B','-c',command.slice(prefix.length,-1)],{input:JSON.stringify({request,code:payload.toString('base64')}),encoding:'utf8',windowsHide:true,timeout:15000});
 assert.equal(r.status,0,r.stderr);assert.deepEqual(JSON.parse(r.stdout),request);
});
import{ROOT,WORKER,WORKER_VERSION,BRACKET_KEYS,assertBracket,readOwned,readRef,hash,assertSourceRows,validateDescriptor,tarToolLinksAllowed,assertCurrentInstallLock}from'../scripts/lib/current-stage-install-contract.mjs';
import{installationPreservation,normalizeCurrentCsp,currentManifest,assertPredecessorNative,installedServedProjection}from'../scripts/lib/current-stage-install-producer.mjs';
import{bracketFor,verifiedInstallationBracket,includePinnedAccessMetadata,assertBackendAssociation,assertCurrentBackendSourceRows,assertWebsiteDependencies,websiteDependencyDigest,WEBSITE_NETWORK,assertInstallPreservation,scopeCurrentHostReadback}from'../scripts/lib/current-stage-install-readback.mjs';
const modulesRoute = `workers/${WORKER}/versions/${WORKER_VERSION}?include=modules,sourcemaps`;

test('only the exact pinned module transfer can outlast the metadata deadline', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  for (const route of ['scripts/' + WORKER + '/settings', modulesRoute + '&more=1', modulesRoute.replace(WORKER_VERSION, 'other')]) {
    const transfer = workerReadWindow(route);
    t.mock.timers.tick(14_000);
    transfer.progress(100);
    t.mock.timers.tick(1_000);
    assert.throws(() => transfer.signal.throwIfAborted(), /worker-metadata-timeout/);
    transfer.close();
  }
});

test('allow a progressing module download to finish and clear its timers', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const transfer = workerReadWindow(modulesRoute);
  const data = Buffer.from(JSON.stringify({success:true, result:{id:WORKER_VERSION}}));
  let i = 0;
  const response = new Response(new ReadableStream({
    pull(controller) {
      if (i === 2) return controller.close();
      t.mock.timers.tick(i === 0 ? 10_000 : 6_128);
      controller.enqueue(i++ === 0 ? data.subarray(0, 24) : data.subarray(24));
    }
  }, {highWaterMark:0}));
  try {
    assert.deepEqual(await readWorkerEnvelope(response, transfer), {id:WORKER_VERSION});
  } finally { transfer.close(); }
  t.mock.timers.tick(60_000);
  assert.equal(transfer.signal.aborted, false);
});

test('no bytes, stalled bodies and trickle transfers all time out', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  for (const progress of [false, true]) {
    const transfer = workerReadWindow(modulesRoute);
    if (progress) {
      t.mock.timers.tick(9_000);
      transfer.progress(1);
    }
    t.mock.timers.tick(14_999);
    assert.equal(transfer.signal.aborted, false);
    transfer.progress(0);
    t.mock.timers.tick(1);
    assert.throws(() => transfer.signal.throwIfAborted(), /worker-modules-stalled/);
    transfer.close();
  }
  const transfer = workerReadWindow(modulesRoute);
  for (let i = 0; i < 4; i++) {
    t.mock.timers.tick(10_000);
    transfer.progress(1);
  }
  t.mock.timers.tick(5_000);
  assert.throws(() => transfer.signal.throwIfAborted(), /worker-modules-timeout/);
  transfer.close();
});

test('reject late, incomplete, oversized and unsuccessful Worker responses', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const transfer = workerReadWindow(modulesRoute);
  try {
    const ok = JSON.stringify({success:true, result:{id:WORKER_VERSION}});
    await assert.rejects(readWorkerEnvelope(new Response(ok, {status:503}), transfer), /worker-get-status/);
    await assert.rejects(readWorkerEnvelope(new Response('{"success":false}'), transfer), /worker-get-status/);
    await assert.rejects(readWorkerEnvelope(new Response(ok.slice(0, -1)), transfer), SyntaxError);
    let cancelled = false;
    const oversized = new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(8 * 1024 * 1024));
        controller.enqueue(new Uint8Array(1));
      },
      cancel() { cancelled = true; }
    }));
    await assert.rejects(readWorkerEnvelope(oversized, transfer), /worker-response-bound/);
    assert.equal(cancelled, true);
    t.mock.timers.tick(15_000);
    await assert.rejects(readWorkerEnvelope(new Response(ok), transfer), /worker-modules-stalled/);
  } finally { transfer.close(); }
});

test('successor installation requires the independently admitted session and exact lock bytes', () => {
  const raw = Buffer.from('session_id: 427\r\nagent: codex\r\n');
  const operationalLock = { sessionId: 427, sha256: hash(raw) };
  const descriptor = { schemaVersion: 2, operationalLock };
  assert.deepEqual(assertCurrentInstallLock(descriptor, raw), operationalLock);
  for (const changed of ['session_id: 428\r\nagent: codex\r\n', 'session_id: 427\nagent: codex\n', 'session_id: 427\nsession_id: 427\n', 'session_id:\n427\n']) {
    assert.throws(() => assertCurrentInstallLock(descriptor, Buffer.from(changed)), /operational-lock-drift/);
  }
  assert.throws(() => assertCurrentInstallLock({ schemaVersion: 2, operationalLock: { ...operationalLock, sessionId: 420 } }, raw), /successor-session/);
  assert.throws(() => assertCurrentInstallLock({ schemaVersion: 2 }, raw), /operational-lock-fields/);
  assert.throws(() => assertCurrentInstallLock({ schemaVersion: 1 }, raw), /operational-lock-S420/);
  assert.equal(assertCurrentInstallLock({ schemaVersion: 1 }, Buffer.from('session_id: 420\n')).sessionId, 420);
});

test('successor host readback limits both static inventory reads to exact owned roots', () => {
  const guard = "re.fullmatch(r'/opt/studio/staging/website-variant-S420-[a-f0-9]{24}',root)";
  const prior = '/opt/studio/staging/website-variant-S426-' + 'a'.repeat(24);
  const current = '/opt/studio/staging/website-variant-S427-' + 'b'.repeat(24);
  assert.equal(scopeCurrentHostReadback(Buffer.from(`need(${guard},'owned-static-root')`), [current, prior]).toString(), `need(root in ${JSON.stringify([current, prior])},'owned-static-root')`);
  for (const roots of [[], [current, '/srv/private'], [current + '/..'], [current, prior, prior.replace('426', '428')]]) {
    assert.throws(() => scopeCurrentHostReadback(Buffer.from(guard), roots), /reviewed-owned-static-roots/);
  }
  assert.throws(() => scopeCurrentHostReadback(Buffer.from(guard + guard), [current]), /exact-historical-static-root-guard/);
});

test('physical serving projection binds uploaded paths and final observed bytes', () => {
  const history = 'data/staging-deploy-history.ndjson';
  const manifest = Buffer.from(`${history}\0index.html`);
  const native = { deploy: { id: '20261214073823' }, archive: { inventory: { fileCount: 2, inventorySha256: hash(Buffer.concat([manifest, Buffer.from('\0')])) } } };
  const row = (file, value) => ({ file, bytes: Buffer.byteLength(value), sha256: hash(Buffer.from(value)) });
  const servedRows = [row(history, 'old'), row('ignis/output/ignored.json', 'ignored'), row('index.html', 'same')];
  const preparation = { servedRows, servedInventorySha256: hash(Buffer.from(JSON.stringify(servedRows))) };
  const observed = [row(history, 'new'), row('index.html', 'same'), row('api/staging-deploy-receipt.json', 'receipt'), row('.rollback/20261214073823/immutable-state.json', 'rollback')];
  const readFinalFile = file => Buffer.from(file === history ? 'new' : 'same');
  const projection = installedServedProjection(native, manifest, preparation, observed, readFinalFile);
  assert.deepEqual(projection.rows, observed.slice(0,2));
  assert.equal(projection.sha256, hash(Buffer.from(JSON.stringify(projection.rows))));
  assert.throws(() => installedServedProjection(native, Buffer.from('index.html\0index.html\0'), preparation, observed, readFinalFile), /native-manifest-inventory/);
  assert.throws(() => installedServedProjection(native, manifest, preparation, [...observed,{...observed[0],file:'extra.html'}], readFinalFile), /unexpected-installed-served-paths/);
  assert.throws(() => installedServedProjection(native, manifest, preparation, observed, () => Buffer.from('inserted')), /installed-served-file-drift/);
  const changed = observed.map(value => value.file === 'index.html' ? row('index.html', 'changed') : value);
  assert.throws(() => installedServedProjection(native, manifest, preparation, changed, file => Buffer.from(file === history ? 'new' : 'changed')), /installed-served-file-drift/);
});

test('backend tree preorder and sorted transport preserve every exact path, byte hash, count and mode',()=>{
 const rows=[{file:'a/root.ts',bytes:7,mode:0o444,sha256:'a'.repeat(64)},{file:'a.ts',bytes:9,mode:0o444,sha256:'b'.repeat(64)}];
 assert.equal(assertCurrentBackendSourceRows([...rows].reverse(),rows),true);
 for(const change of [{mode:0o644},{bytes:8},{sha256:'c'.repeat(64)}])assert.throws(()=>assertCurrentBackendSourceRows([{...rows[0],...change},rows[1]],rows));
 assert.throws(()=>assertCurrentBackendSourceRows([rows[0],rows[0]],rows));assert.throws(()=>assertCurrentBackendSourceRows([rows[0]],rows));
});
import{consumeCurrentStageInstallation,assertCurrentStageInstallation,readCurrentInstallationState,assertPhysicalPredecessorArtifacts}from'../scripts/lib/current-stage-install-runtime.mjs';
import{createStagingDeployReceipt}from'../scripts/lib/staging-deploy-receipt.mjs';
import{assertCurrentRoute,rewriteCurrentGuideHtml,sourceSecurityHeaders}from'../scripts/lib/current-stage-install-http.mjs';
import{assertCurrentProductionInstallation,consumeCurrentProductionInstallation,assertProductionMigrationCatalog,PRODUCTION_BRACKET_KEYS}from'../scripts/lib/current-stage-install-production.mjs';
const H='a'.repeat(64);function bracket(){return{sourceCommit:'b'.repeat(40),workerVersionId:WORKER_VERSION,...Object.fromEntries(BRACKET_KEYS.slice(2).map(k=>[k,H]))};}
function dependencyFixture(){
 const rows=['db','auth','rest','gateway','retained-stopped','backend'].map((name,i)=>({id:String(i+1).repeat(64),name:'/website-stage-data-'+name+'-1',image:'exact-image',configSha256:H,running:name!=='retained-stopped',startedAt:'fixed',health:null,mounts:[],networks:{[WEBSITE_NETWORK]:{NetworkID:H,EndpointID:name==='retained-stopped'?'':'ep'+i,Aliases:[name],MacAddress:'mac'+i,IPAddress:name==='retained-stopped'?'':'10.0.0.'+(i+1),IPPrefixLen:24,GlobalIPv6Address:'',GlobalIPv6PrefixLen:0}}}));
 const containers=Object.fromEntries(rows.filter(r=>r.running).map(r=>[r.id,{Name:r.name.slice(1),EndpointID:r.networks[WEBSITE_NETWORK].EndpointID,MacAddress:r.networks[WEBSITE_NETWORK].MacAddress,IPv4Address:r.networks[WEBSITE_NETWORK].IPAddress+'/24',IPv6Address:''}]));
 const host={workloads:{all:rows,owned:Object.fromEntries(['db','auth','rest','gateway'].map((n,i)=>[n,rows[i]])),ownedSha256:H,allSha256:H},websiteNetwork:{definition:{Id:H,Name:WEBSITE_NETWORK,Internal:true,Driver:'bridge',Options:{}},containers}},prior=rows.slice(0,-1).map(r=>({...structuredClone(r),networks:[WEBSITE_NETWORK]})),plan={operation:H,predecessor:{snapshot:{networkId:H,containers:prior}}},result={operation:H,createdId:rows.at(-1).id},independent={result:'independent-installed-preservation-pass',createdId:result.createdId,container:structuredClone(rows.at(-1))};
 assertWebsiteDependencies(host,plan,result,independent);return{host,plan,result,independent};
}
async function runActualObserver(mutate){
 const source=fs.readFileSync(new URL('../scripts/lib/current-stage-install-observer.mjs',import.meta.url),'utf8');
 const start=source.indexOf('export async function observeCurrentInstallation(');assert.ok(start>=0);
 const frozen={sourceCommit:'b'.repeat(40),sourceTreeSha:'c'.repeat(40),verifierContractSha256:H},before={worker:{workerVersionId:WORKER_VERSION,resourcesSha256:H,observedAt:new Date().toISOString()},host:{...dependencyFixture().host,backend:{sourceClosureSha256:H},retainedInventory:{sha256:H},staticInventory:{sha256:H,rows:[{file:'api/candidate-artifact-manifest.json',sha256:H}]},...configurationFixture(),gateway:{sha256:H},binary:{sha256:H},database:{policyCatalogSha256:H,tables:[{schema:'public',name:'fixture'}]}}},after=structuredClone(before);
 mutate(after);const receipt={stageVariant:{fullInventorySha256:H},installationEvidence:{installReceiptSha256:H,postReceiptSha256:H}},installation={schemaVersion:2,receipt,stageNative:{scope:'s419-current-existing-actor-pair-v1',finishedAt:new Date(Date.now()-1000).toISOString()}},state={execution:{migrationReceipt:{sha256:H}},result:{installation:{receipt},expectedBracket:bracketFor(frozen,before,H),preimage:{file:'preimage'},post:{file:'post',sha256:H},nativeReceipt:{file:'native'}}};
 const artifacts={preimage:{host:{origin:{root:'/prior'},staticInventory:{sha256:H}}},post:{after:before,preservation:installationPreservation(...pair())},native:{deploy:{remoteRoot:'/current'}}};let reads=0;
 const context={Date,Buffer,hash,digest,canonical,need,websiteDependencyDigest,workloadObservations,assertInstallPreservation,currentManifest,CURRENT_PRESERVATION_SCOPE,validateCurrentPreservationProjection,verifiedInstallationBracket,
  readCurrentInstallationState:()=>state,readRef:ref=>{assert.ok(Object.hasOwn(artifacts,ref.file));return Buffer.from(JSON.stringify(artifacts[ref.file]));},
  readOwned:file=>{assert.equal(file,'scripts/lib/current-stage-install-observer.mjs');return Buffer.from(source);},
  currentReadback:async(execution,options)=>{assert.equal(execution,state.execution);assert.equal(canonical(options),canonical({expectedRoot:'/current',retainedRoot:'/prior'}));return[before,after][reads++];}};
 vm.createContext(context);vm.runInContext(source.slice(start).replace('export async function','async function'),context);
 const now=Date.now(),request={sourceCommit:frozen.sourceCommit,requestedAtEpochMs:now-1000,deadlineEpochMs:now+60000},descriptor={actualRelationCount:1,actualRelationManifestSha256:digest(currentManifest(before.host)),dependencyRows:[]};
 const result=await context.observeCurrentInstallation({root:ROOT,frozen,request,installation,runtimeBindings:{},descriptor});assert.equal(reads,2);return result;
}
test('actual protected observer accepts foreign change between readbacks and records no global preservation claim',async()=>{
 const r=await runActualObserver(after=>after.host.workloads.all.push({id:'foreign-project-new-id',name:'/foreign-project',networks:{foreign:{}}}));
 assert.equal(r.preservationProjection.guardResults.websiteDependencyWorkloadsPreserved,true);assert.equal(r.preservationProjection.globalWorkloadPreservationClaimed,false);
 assert.notEqual(r.preservationProjection.workloadObservations.beforeForeignSha256,r.preservationProjection.workloadObservations.afterForeignSha256);
});
test('actual protected observer refuses required-member mutation and unknown internal-network attachment',async()=>{
 await assert.rejects(runActualObserver(after=>after.host.workloads.all[0].image='foreign-image'),/current-observer-stable-bracket/);
 await assert.rejects(runActualObserver(after=>after.host.workloads.all.push({...structuredClone(after.host.workloads.all[0]),id:'foreign-id'})),/website-dependency-observation-binding/);
});

test('required workload scope is derived from V6 predecessor plus independent created identity, including stopped members',()=>{
 const f=dependencyFixture();assert.equal(f.host.workloads.required.participants.length,6);assert.equal(f.host.workloads.required.participants.filter(r=>!r.running).length,1);
 for(const mutate of [x=>x.host.workloads.all.pop(),x=>x.host.workloads.all[0].configSha256='drift',x=>x.host.workloads.all[0].image='drift',x=>x.host.workloads.all[0].running=false,x=>x.result.operation='foreign',x=>x.host.websiteNetwork.definition.Internal=false,x=>x.host.websiteNetwork.definition.Id='foreign']){const x=structuredClone(f);mutate(x);assert.throws(()=>assertWebsiteDependencies(x.host,x.plan,x.result,x.independent));}
});
test('a reviewed stage Auth replacement preserves the exact checks on every other participant',()=>{
 const fixture=dependencyFixture();
 const {host,plan,result,independent}=fixture;
 host.gateway={sha256:H};
 const original=host.workloads.owned.auth;
 const id='a'.repeat(64);
 const replacement={...structuredClone(original),id,configSha256:'b'.repeat(64)};
 host.workloads.all[1]=replacement;
 host.workloads.owned.auth=replacement;
 host.websiteNetwork.containers[id]=host.websiteNetwork.containers[original.id];
 delete host.websiteNetwork.containers[original.id];
 const authority={schemaVersion:1,scope:'s427-website-owned-auth-dependency-successor-v1',backendOperation:plan.operation,gatewaySha256:H,networkId:H,
  before:{id:original.id,configSha256:original.configSha256},
  after:{id,name:replacement.name,image:replacement.image,configSha256:replacement.configSha256,running:true,rowSha256:digest(replacement)}};
 assert.throws(()=>assertWebsiteDependencies(host,plan,result,independent),/website-exact-participant-set/);
 assert.equal(assertWebsiteDependencies(host,plan,result,independent,authority),websiteDependencyDigest(host));
 for(const mutate of [
  (x,a)=>{a.before.id=x.host.workloads.owned.db.id;},
  (x,a)=>{a.gatewaySha256='c'.repeat(64);},
  (x,a)=>{a.backendOperation='c'.repeat(64);},
  x=>{x.host.workloads.owned.auth.networks[WEBSITE_NETWORK].Aliases.push('foreign');},
  x=>{x.host.workloads.all[2].configSha256='rolled-forward-unrelated-service';},
  x=>{x.host.websiteNetwork.containers[id].EndpointID='wrong-attachment';},
  x=>{x.host.workloads.all.push(original);},
 ]) {
  const x=structuredClone(fixture),a=structuredClone(authority);
  mutate(x,a);
  assert.throws(()=>assertWebsiteDependencies(x.host,x.plan,x.result,x.independent,a));
 }
});
test('unknown attach, detach, endpoint and alias drift cannot be hidden as foreign churn',()=>{
 const original=dependencyFixture();
 for(const mutate of [x=>x.host.workloads.all.push({...structuredClone(x.host.workloads.all[0]),id:'f'.repeat(64)}),x=>delete x.host.workloads.all[0].networks[WEBSITE_NETWORK],x=>x.host.websiteNetwork.containers.extra={},x=>x.host.websiteNetwork.containers[x.host.workloads.all[0].id].EndpointID='foreign',x=>x.host.workloads.all[0].networks[WEBSITE_NETWORK].Aliases.push('foreign'),x=>x.host.workloads.all[0].mounts.push({Source:'/foreign',RW:true}),x=>x.host.websiteNetwork.definition.Options.changed=true]){
  const x=structuredClone(original);mutate(x);let refused=false;try{assertWebsiteDependencies(x.host,x.plan,x.result,x.independent);refused=websiteDependencyDigest(x.host)!==websiteDependencyDigest(original.host);}catch{refused=true;}assert.equal(refused,true);
 }
});
test('foreign Studio churn is observed without asserting global workload preservation',()=>{
 const[b,a]=pair();a.host.workloads.all.push({id:'foreign',name:'/different-project',image:'new',networks:{unrelated:{}}});
 const p=installationPreservation(b,a);assert.equal(p.globalWorkloadPreservationClaimed,false);assert.notEqual(p.workloadObservations.beforeForeignSha256,p.workloadObservations.afterForeignSha256);assert.equal(p.guardResults.websiteDependenciesUnchanged,true);assert.equal(assertInstallPreservation(p),p);
 assert.throws(()=>assertInstallPreservation({...p,globalWorkloadPreservationClaimed:true}));
});
function pair(){const b={worker:{versionSha256:H,settingsSha256:H,moduleInventorySha256:H},host:{...dependencyFixture().host,gateway:{sha256:H},binary:{sha256:H},database:{actual:'all-owned-data-and-policy'},staticInventory:{sha256:H},sourceGraph:{'/etc/caddy/conf.d/website-origin-staging.caddy':{sha256:'before'},'/etc/caddy/vaultspark-staging-headers.caddy':{sha256:'before'},'/etc/caddy/unrelated.caddy':{sha256:H}}}},a=structuredClone(b);a.host.retainedInventory={sha256:H};a.host.sourceGraph['/etc/caddy/conf.d/website-origin-staging.caddy'].sha256='owned-change';return[b,a];}
test('eight-key bracket accepts exact current Worker and refuses extras/historical Worker',()=>{assert.deepEqual(assertBracket(bracket()),bracket());assert.throws(()=>assertBracket({...bracket(),extra:true}));assert.throws(()=>assertBracket({...bracket(),workerVersionId:'d9bdd239-3fb7-43a3-9630-a7fe8d39922e'}));assert.throws(()=>assertBracket({...bracket(),sourceCommit:'not-G'}));});
test('real immutable install permits only its owned Caddy source change and retained exact old inventory',()=>{const[b,a]=pair();assert.equal(installationPreservation(b,a).guardResults.databaseUnchanged,true);assert.deepEqual(b,pair()[0]);});
for(const field of['worker','workloads','database','gateway','binary','retained','unrelated'])test('install refuses '+field+' drift',()=>{const[b,a]=pair();if(field==='worker')a.worker.versionSha256='drift';if(field==='workloads')a.host.workloads.all[0].image='drift';if(field==='database')a.host.database.actual='drift';if(field==='gateway'||field==='binary')a.host[field].sha256='drift';if(field==='retained')a.host.retainedInventory.sha256='drift';if(field==='unrelated')a.host.sourceGraph['/etc/caddy/unrelated.caddy'].sha256='drift';assert.throws(()=>installationPreservation(b,a));});
test('unbranded capabilities and caller runtimes refuse before IO',async()=>{assert.throws(()=>consumeCurrentStageInstallation({}),/source-admitted-one-use/);await assert.rejects(assertCurrentStageInstallation({}),/source-owned-unmodified/);assert.throws(()=>readCurrentInstallationState({root:ROOT,frozen:{},runtimeBindings:{},descriptor:{},role:'nativeProducer'}),/single-current-install-role/);});
test('current source and descriptor reject empty/foreign shape without provider calls',()=>{assert.throws(()=>assertSourceRows([]),/source-row-count/);assert.throws(()=>validateDescriptor({}),/descriptor-fields/);assert.throws(()=>readOwned('../foreign'),/owned-path/);assert.throws(()=>readOwned('.cache/../foreign'),/owned-path/);});
test('owned file hash/size/single-link refusal preserves bytes',t=>{const dir=fs.mkdtempSync(path.join(ROOT,'.cache','current-install-test-'));t.after(()=>{assert.ok(path.resolve(dir).startsWith(path.resolve(ROOT,'.cache')+path.sep));fs.rmSync(dir,{recursive:true,force:true});});const f=path.join(dir,'regular.json');fs.writeFileSync(f,'fixture');const file=path.relative(ROOT,f).split(path.sep).join('/'),r={file,bytes:7,sha256:hash(Buffer.from('fixture'))};assert.equal(readRef(r).toString(),'fixture');assert.throws(()=>readRef({...r,bytes:8}),/reference-drift/);assert.throws(()=>readRef({...r,sha256:H}),/reference-drift/);fs.linkSync(f,path.join(dir,'second-link'));assert.throws(()=>readRef(r),/regular-single-link/);assert.equal(fs.readFileSync(f,'utf8'),'fixture');});
test('CSP normalization preserves current canonical comparison convention',()=>{assert.equal(normalizeCurrentCsp("script-src 'self' 'nonce-abc123' 'sha256-abcd' 'strict-dynamic'; object-src 'none'"),"script-src 'self'; object-src 'none';");});
test('actual catalogue projection and semantic bracket exclude changing database rows but pin schema and immutable resources',()=>{const proof={worker:{workerVersionId:WORKER_VERSION,resourcesSha256:H},host:{staticInventory:{sha256:H,rows:[{file:'api/candidate-artifact-manifest.json',sha256:H}]},backend:{sourceClosureSha256:H},sourceGraphSha256:H,...dependencyFixture().host,gateway:{sha256:H},binary:{sha256:H},database:{policyCatalogSha256:H,tables:[{schema:'public',name:'b'},{schema:'auth',name:'a'}]}}};assert.deepEqual(currentManifest(proof.host),[{schema:'auth',name:'a'},{schema:'public',name:'b'}]);const a=bracketFor({sourceCommit:'b'.repeat(40)},proof,H);assert.deepEqual(Object.keys(a),BRACKET_KEYS);proof.host.database.allDataSha256='legitimate preceding user lifecycle';assert.deepEqual(bracketFor({sourceCommit:'b'.repeat(40)},proof,H),a);proof.host.database.policyCatalogSha256='d'.repeat(64);assert.notEqual(bracketFor({sourceCommit:'b'.repeat(40)},proof,H).stableBracketSha256,a.stableBracketSha256);});
test('default producer subprocess is inert and invalid mode performs no preparation',()=>{const run=args=>spawnSync(process.execPath,['scripts/lib/current-stage-install-producer.mjs',...args],{cwd:ROOT,encoding:'utf8',windowsHide:true});const inert=run([]);assert.equal(inert.status,0);assert.equal(JSON.parse(inert.stdout).mode,'inert');const bad=run(['--unknown']);assert.equal(bad.status,1);assert.match(bad.stderr,/fixed-mode/);});
function httpFixture(){const nonce='abcdefghijklmnop12345678',guideAssets=Object.fromEntries([['ambientCore','ambient-core'],['journeyConductor','journey-conductor'],['constellationTracker','constellation-tracker'],['pwaInstall','pwa-install']].map(([k,stem])=>[k,{path:'assets/'+stem+'.shell-bbbbbbbbbb.js'}])),recipe={workerCsp:"default-src 'self'; script-src 'self';",guideAssets,securityHeaders:{'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}},expectedHtml='<!doctype html><html><head><script src="/assets/ambient-core.shell-aaaaaaaaaa.js"></script><style>x{}</style></head><body>Exact published text</body></html>',actualHtml=rewriteCurrentGuideHtml(expectedHtml,guideAssets).replace(/<(script|style)([^>]*)>/g,(_m,tag,attrs)=>'<'+tag+attrs+' nonce="'+nonce+'">').replace('</head>','<meta name="csp-nonce" content="'+nonce+'"></head>'),headers=new Headers({'content-security-policy':"default-src 'self'; script-src 'self' 'nonce-"+nonce+"' 'strict-dynamic';",'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','content-security-policy-report-only':"require-trusted-types-for 'script'; report-to vs-tt"});return{recipe,expectedHtml,actualHtml,headers};}
test('HTTP proof allows only exact source-owned guide rewrite and matching nonce/meta transformation',()=>{const x=httpFixture(),r=assertCurrentRoute(x);assert.deepEqual(r.shellPaths,['assets/ambient-core.shell-bbbbbbbbbb.js']);assert.equal(r.rawHtmlEqualityClaimed,false);});
test('HTTP proof refuses changed text even with identical route shells',()=>{const x=httpFixture();x.actualHtml=x.actualHtml.replace('Exact published text','unexpected response');assert.throws(()=>assertCurrentRoute(x),/exact-installed-html/);});
test('HTTP proof refuses unexpected response-derived CSP',()=>{const x=httpFixture();x.headers.set('content-security-policy',x.headers.get('content-security-policy').replace("script-src 'self'","script-src *"));assert.throws(()=>assertCurrentRoute(x),/source-owned-nonce-worker-csp/);});
test('HTTP proof refuses security header and Trusted Types policy drift',()=>{for(const[name,value]of[['referrer-policy','unsafe-url'],['content-security-policy-report-only','wrong']]){const x=httpFixture();x.headers.set(name,value);assert.throws(()=>assertCurrentRoute(x),/source-owned/);}});
test('HTTP proof refuses inconsistent nonce, additional executable tag, and extra nonce meta',()=>{for(const mutate of[s=>s.replace('nonce="abcdefghijklmnop12345678"','nonce="differentnoncevalue123456"'),s=>s.replace('</head>','<script nonce="abcdefghijklmnop12345678">bad()</script></head>'),s=>s.replace('</head>','<meta name="csp-nonce" content="abcdefghijklmnop12345678"></head>')]){const x=httpFixture();x.actualHtml=mutate(x.actualHtml);assert.throws(()=>assertCurrentRoute(x));}});
test('guide rewrite never changes integrity-bound scripts',()=>{const x=httpFixture(),s='<script integrity="sha256-fixed" src="/assets/ambient-core.shell-aaaaaaaaaa.js"></script>';assert.equal(rewriteCurrentGuideHtml(s,x.recipe.guideAssets),s);});
test('security recipe comes from nine literal source-owned Worker headers',()=>{const source=fs.readFileSync(path.join(ROOT,'cloudflare/security-headers-worker.js'),'utf8'),headers=sourceSecurityHeaders(source);assert.equal(Object.keys(headers).length,9);assert.equal(headers['strict-transport-security'],'max-age=31536000; includeSubDomains; preload');assert.throws(()=>sourceSecurityHeaders(source.replace("'X-Frame-Options': 'SAMEORIGIN',","'X-Frame-Options': runtimeValue,")),/literal-complete/);});
test('HTML-looking strings inside inline scripts and comments are exact data, not Worker-rewritten tags',()=>{const x=httpFixture(),text='const example = `<script src="/assets/ambient-core.shell-aaaaaaaaaa.js">`; const meta = `<meta name="csp-nonce" content="inert-example">`;';x.expectedHtml=x.expectedHtml.replace('</script>',text+'</script>').replace('<body>','<body><!-- <script src="/assets/ambient-core.shell-aaaaaaaaaa.js"> -->');x.actualHtml=x.actualHtml.replace('</script>',text+'</script>').replace('<body>','<body><!-- <script src="/assets/ambient-core.shell-aaaaaaaaaa.js"> -->');assert.doesNotThrow(()=>assertCurrentRoute(x));x.actualHtml=x.actualHtml.replace('inert-example','changed inert content');assert.throws(()=>assertCurrentRoute(x),/exact-installed-html/);});
test('production context and runtime JSON cannot substitute for canonical admitted ownership',async()=>{await assert.rejects(consumeCurrentProductionInstallation({}));await assert.rejects(assertCurrentProductionInstallation({}),/source-owned-production-runtime/);assert.equal(PRODUCTION_BRACKET_KEYS.length,7);assert.ok(PRODUCTION_BRACKET_KEYS.includes('applicationInventorySha256'));assert.ok(!PRODUCTION_BRACKET_KEYS.includes('stageManifestSha256'));});
test('production canonical admission body, service-only RPC/table ACL and paused budget are all required',()=>{const source=fs.readFileSync(path.join(ROOT,'supabase/migrations/20261123041000_website_ai_request_limits.sql'),'utf8'),body=/as \$\$([\s\S]*?)\$\$;/.exec(source)[1],valid={routine:{body,securityDefiner:true,config:['search_path=pg_catalog, public'],anonExecute:false,authenticatedExecute:false,serviceExecute:true},table:{rls:true,anonSelect:false,authenticatedSelect:false,serviceSelect:false},askCaps:[{enabled:false,cap_usd_daily:0}]};assert.equal(assertProductionMigrationCatalog(valid,source),true);for(const mutate of[v=>v.routine.body+='changed',v=>v.routine.anonExecute=true,v=>v.table.serviceSelect=true,v=>v.askCaps[0].enabled=true,v=>v.askCaps[0].cap_usd_daily=1]){const v=structuredClone(valid);mutate(v);assert.throws(()=>assertProductionMigrationCatalog(v,source));}assert.throws(()=>assertProductionMigrationCatalog(valid,source+'changed'));});
test('only exact observed System32 tar tool permits its Windows two-link OS materialization',()=>{assert.equal(tarToolLinksAllowed('C:\\WINDOWS\\system32\\tar.exe',2,'win32'),true);assert.equal(tarToolLinksAllowed('C:\\foreign\\tar.exe',2,'win32'),false);assert.equal(tarToolLinksAllowed('C:\\WINDOWS\\system32\\tar.exe',3,'win32'),false);assert.equal(tarToolLinksAllowed('/usr/bin/tar',2,'linux'),false);assert.equal(tarToolLinksAllowed('/usr/bin/tar',1,'linux'),true);});
function backendFixture(){const operation='b'.repeat(64),container={id:'owned',name:'/owned',image:'exact-image',running:true,mounts:[{Source:'/owned/source',Destination:'/home/deno/functions',RW:false}],networks:['private'],configSha256:H},host={backend:{container:structuredClone(container),networkInternal:true,networkId:H,roleSlots:[{name:'SUPABASE_ANON_KEY',sha256:H},{name:'SUPABASE_SERVICE_ROLE_KEY',sha256:'c'.repeat(64)}]},gateway:{sha256:H,identity:['dev','7',0o100600,1001,1001]},workloads:{all:[{id:'owned',networks:{private:{Aliases:['selected13-successor-'+operation.slice(0,16)]}}}]}},result={createdId:'owned',kongSha256:H},plan={operation,predecessor:{snapshot:{networkId:H}},reviewedRoleTuple:{anonSha256:H,serviceSha256:'c'.repeat(64)}},independent={result:'independent-installed-preservation-pass',createdId:'owned',container,kong:{sha256:H,inode:7,uid:1001,gid:1001,mode:0o600},roleTupleMatched:true,authFlagsPreserved:true,modelKeys:false};return{host,result,plan,independent};}
test('fresh backend association requires exact actual gateway/config/mounts/network and canonical role tuple',()=>{const x=backendFixture();assert.equal(assertBackendAssociation(x.host,x.result,x.plan,x.independent),true);for(const mutate of[v=>v.host.gateway.sha256='drift',v=>v.host.backend.container.configSha256='drift',v=>v.host.backend.container.mounts[0].RW=true,v=>v.host.backend.container.networks=['foreign'],v=>v.host.backend.networkId='foreign',v=>v.host.backend.roleSlots[0].sha256='foreign',v=>v.host.workloads.all.push({...structuredClone(v.host.workloads.all[0]),id:'foreign'})]){const v=structuredClone(x);mutate(v);assert.throws(()=>assertBackendAssociation(v.host,v.result,v.plan,v.independent));}});
function predecessorFixture(){const root='/opt/studio/staging/website-variant-S420-'+'a'.repeat(24),native=createStagingDeployReceipt({generatedAt:'2026-07-28T00:00:00.000Z',commitSha:'a'.repeat(40),sourceFingerprint:'b'.repeat(24),candidateRoot:'c'.repeat(64),candidateLeafCount:24,archiveSha256:'d'.repeat(64),archiveBytes:1024,deployId:'20260728000000',manifestFileCount:42,remoteFileCount:42,remoteRoot:root,parity:{generatedAt:'2026-07-28T00:00:01.000Z',candidateReady:true,candidateFindings:[],candidateBuildSha:'a'.repeat(40),stagingBuildSha:'a'.repeat(40),artifactManifest:{candidateRoot:'c'.repeat(64),stagingRoot:'c'.repeat(64),matched:true}},remoteVerified:true}),bytes=Buffer.from(JSON.stringify(native)),nativeRef={file:'.cache/public-native.json',sha256:hash(bytes),bytes:bytes.length},sealRef={file:'.cache/current-seal.json',sha256:'e'.repeat(64),bytes:1},postRef={file:'.cache/current-post.json',sha256:'f'.repeat(64),bytes:1},preRef={file:'.cache/preimage.json',sha256:'d'.repeat(64),bytes:1},preimage={capturedAt:'2026-12-08T13:00:00.000Z',host:{origin:{root},staticInventory:{sha256:H,rows:[{file:'api/staging-deploy-receipt.json',sha256:nativeRef.sha256,bytes:nativeRef.bytes}]}}},result={preimage:preRef,physicalPredecessor:{seal:sealRef,nativeReceipt:nativeRef,post:postRef},installation:{receipt:{predecessor:{sealSha256:sealRef.sha256,installReceiptSha256:nativeRef.sha256,postReceiptSha256:postRef.sha256,receiptId:null},lineage:{independentReviewSha256:H}}}},seal={schemaVersion:1,session:419,scope:'s419-current-observed-predecessor-seal-v1',createdAt:'2026-12-08T13:00:01.000Z',createdNowNotHistoricalSeal:true,previousHistoricalSealIdentityClaimed:false,physicalRoot:root,observedPredecessorSourceCommit:native.source.commitSha,inventorySha256:H,inventory:preimage.host.staticInventory,observedReadback:preRef,nativeReceipt:nativeRef,independentReview:{sha256:H}},post={schemaVersion:1,scope:'s419-current-observed-predecessor-post-v1',observedAt:'2026-12-08T13:00:02.000Z',readOnly:true,historicalSourceRestamped:false,physicalRoot:root,seal:sealRef,nativeReceipt:nativeRef,actualReadback:{...structuredClone(preimage),capturedAt:'2026-12-08T13:00:02.000Z'}},association={logicalLedgerHeadIsPhysicalPredecessorClaimed:false,logicalLedgerHeadReceiptId:null,physicalPredecessor:{root,seal:sealRef,nativeReceipt:nativeRef,post:postRef}};return{result,preimage,seal,post,native,association};}
test('new typed predecessor seal/post bind actual native raw receipt and distinguish logical ledger head',()=>{const x=predecessorFixture();assert.equal(assertPhysicalPredecessorArtifacts(x.result,x.preimage,x.seal,x.post,x.native,x.association),true);for(const mutate of[v=>v.result.installation.receipt.predecessor.installReceiptSha256=v.result.preimage.sha256,v=>v.result.installation.receipt.predecessor.postReceiptSha256=v.result.preimage.sha256,v=>v.seal.previousHistoricalSealIdentityClaimed=true,v=>v.association.logicalLedgerHeadIsPhysicalPredecessorClaimed=true,v=>v.preimage.host.staticInventory.rows[0].sha256='foreign',v=>v.post.actualReadback.host.origin.root='/foreign']){const v=structuredClone(x);mutate(v);assert.throws(()=>assertPhysicalPredecessorArtifacts(v.result,v.preimage,v.seal,v.post,v.native,v.association));}});

// The actual fixed native runner is evaluated with an intercepted execution boundary;
// children below are inert local Node programs, never the deployment script.
function nativeTransportFixture(program,override={}){
 const source=fs.readFileSync(new URL('../scripts/lib/current-stage-install-producer.mjs',import.meta.url),'utf8');
 const start=source.indexOf('async function nativeInstallTransport('),end=source.indexOf('function safeFailureCauseCode(',start);
 assert.ok(start>=0&&end>start);let calls=0;
 const predecessor = {root:'/opt/studio/staging/website-variant-S426-'+'a'.repeat(24), vhostSha256:'b'.repeat(64)};
 const runner=vm.runInNewContext('('+source.slice(start,end).trim()+')',{ROOT,path,process,execFileAsync:async(file,args,options)=>{
  calls++;assert.equal(file,process.execPath);assert.deepEqual(Array.from(args),[path.join(ROOT,'scripts/deploy-staging.mjs'),'--immutable','--isolated-data','--retain-archive',`--session-lock-sha256=${H}`,`--expected-predecessor=${predecessor.root}:${predecessor.vhostSha256}`]);
  assert.deepEqual(JSON.parse(JSON.stringify(options)),{cwd:ROOT,windowsHide:true,encoding:'utf8',timeout:1800000,maxBuffer:4194304});
  return installTestExecFile(process.execPath,['-e',program],{...options,...override});
 }});
 return{runner:()=>runner(H,predecessor),calls:()=>calls};
}
test('native install runner keeps event loop alive and preserves output with one fixed invocation',async()=>{
 const x=nativeTransportFixture('setTimeout(()=>{process.stdout.write("out");process.stderr.write("err")},150)');let ticks=0;const timer=setInterval(()=>ticks++,5);
 try{const r=await x.runner();assert.equal(r.status,0);assert.equal(r.signal,null);assert.equal(r.stdout,'out');assert.equal(r.stderr,'err');assert.ok(ticks>=3,'parent timers run while child remains active');assert.equal(x.calls(),1);}finally{clearInterval(timer);}
});
test('native install runner preserves nonzero exit status and captured output without retry',async()=>{
 const x=nativeTransportFixture('process.stdout.write("out");process.stderr.write("err");process.exit(7)');const r=await x.runner();assert.equal(r.status,7);assert.equal(r.signal,null);assert.equal(r.stdout,'out');assert.equal(r.stderr,'err');assert.equal(x.calls(),1);
});
test('native install runner refuses timed-out children without retry',async()=>{
 const x=nativeTransportFixture('setTimeout(()=>{},10000)',{timeout:100});const r=await x.runner();assert.equal(r.status,null);assert.ok(r.error);assert.ok(r.signal);assert.equal(x.calls(),1);
});
test('native install runner refuses output exceeding the existing capture bound without retry',async()=>{
 const x=nativeTransportFixture('process.stdout.write("x".repeat(4194305))');const r=await x.runner();assert.equal(r.status,null);assert.equal(r.error.code,'ERR_CHILD_PROCESS_STDIO_MAXBUFFER');assert.ok(Buffer.byteLength(r.stdout)<=4194304);assert.equal(x.calls(),1);
});
test('failure telemetry exposes only allowlisted cause codes, never arbitrary values',()=>{
 const source=fs.readFileSync(new URL('../scripts/lib/current-stage-install-producer.mjs',import.meta.url),'utf8'),start=source.indexOf('function safeFailureCauseCode('),end=source.indexOf('function sameFrozen(',start);
 const safe=vm.runInNewContext('('+source.slice(start,end).trim()+')');assert.equal(safe({cause:{code:'ECONNRESET'}}),'ECONNRESET');assert.equal(safe({code:'ENOENT'}),'ENOENT');assert.equal(safe({cause:{code:'private-value'},code:'private-value'}),null);assert.equal(safe({message:'private-value'}),null);
});

function configurationFixture() {
 const row = {identity:['42','17',33188,0,0,100,'1772223334445556667','1772223334445556668',1], sha256:H};
 const sourceGraph = {'/etc/caddy/conf.d/example.caddy':row};
 return {sourceGraph, sourceGraphSha256:hash(JSON.stringify(sourceGraph)), liveConfigSha256:H, adaptedConfigSha256:H};
}

function configurationProof() {
 const host = {...dependencyFixture().host, ...configurationFixture(), backend:{sourceClosureSha256:H},
   gateway:{sha256:H}, binary:{sha256:H}, database:{policyCatalogSha256:H},
   staticInventory:{sha256:H, rows:[{file:'api/candidate-artifact-manifest.json',sha256:H}]}};
 return {worker:{workerVersionId:WORKER_VERSION, resourcesSha256:H}, host};
}

test('configuration verification binds raw installation, routing and each live read', () => {
 const frozen = {sourceCommit:'b'.repeat(40)}, proof = configurationProof();
 const expected = bracketFor(frozen, proof, H);
 const verify = (a,b) => verifiedInstallationBracket(frozen, proof.host, a, b, H, expected, 'changed-bracket');
 const first = structuredClone(proof);
 assert.deepEqual(verify(first, null), {bracket:expected, changedFiles:0});
 assert.deepEqual(verify(first, structuredClone(first)), {bracket:expected, changedFiles:0});
 assert.throws(() => verify(first, first), /live-configuration-drift/);
 for (const change of [
   p => {p.host.sourceGraphSha256 = 'd'.repeat(64);},
   p => {p.host.adaptedConfigSha256 = p.host.liveConfigSha256 = 'd'.repeat(64);},
   p => {p.host.liveConfigSha256 = 'd'.repeat(64);},
   p => {p.host.gateway.sha256 = 'd'.repeat(64);},
   p => {p.worker.resourcesSha256 = 'd'.repeat(64);},
   p => {delete p.host.sourceGraph;},
   p => {Object.values(p.host.sourceGraph)[0].identity.length = 8;},
   p => {Object.values(p.host.sourceGraph)[0].other = true;},
   p => {
     Object.values(p.host.sourceGraph)[0].identity[6] = '300';
     p.host.sourceGraphSha256 = hash(JSON.stringify(p.host.sourceGraph));
   },
 ]) {
   const changed = structuredClone(proof);
   change(changed);
   assert.throws(() => verify(changed, null));
   assert.throws(() => verify(first, changed));
   assert.throws(() => verify(changed, structuredClone(changed)));
 }
});

test('two fresh reads allow only the two timestamp slots at a pinned path', () => {
 // Use one synthetic path in a local test copy. The production verifier accepts
 // no configuration override. The actual host pins are checked in release review.
 const source = fs.readFileSync(new URL('../scripts/lib/current-stage-install-readback.mjs', import.meta.url),'utf8');
 const start = source.indexOf('const timestampOnlyPathPins = new Set([');
 assert.ok(start > 0);
 const end = source.indexOf('// End of the installed configuration comparison.', start);
 assert.ok(end > start);
 const block = source.slice(start, end).replaceAll('export function ', 'function ');
 const pins = [...block.slice(0, block.indexOf(']);')).matchAll(/'([a-f0-9]{64})'/g)].map(m => m[1]);
 assert.equal(new Set(pins).size, 5);
 const context = {hash, Buffer, canonical, need, bracketFor, hash64:v=>/^[a-f0-9]{64}$/.test(v)};
 vm.createContext(context);
 vm.runInContext(block.replace(pins[0], hash('/etc/caddy/conf.d/example.caddy')), context);
 const frozen = {sourceCommit:'b'.repeat(40)}, proof = configurationProof();
 Object.values(proof.host.sourceGraph)[0].xattrsSha256 = H;
 proof.host.sourceGraphSha256 = hash(JSON.stringify(proof.host.sourceGraph));
 const expected = bracketFor(frozen,proof,H);
 const verify = (a,b) => context.verifiedInstallationBracket(frozen,proof.host,a,b,H,expected,'changed-bracket');
 const edited = (index,value) => {
   const copy = structuredClone(proof);
   const row = Object.values(copy.host.sourceGraph)[0];
   if (index === 'sha256') row.sha256 = value;
   else row.identity[index] = value;
   copy.host.sourceGraphSha256 = hash(JSON.stringify(copy.host.sourceGraph));
   return copy;
 };
 for (const i of [6,7]) {
   const a = edited(i,'299'), b = structuredClone(a), saved = JSON.stringify([proof,a,b]);
   const result = verify(a,b);
   assert.equal(result.changedFiles,1);
   assert.deepEqual(result.bracket, expected);
   assert.equal(JSON.stringify([proof,a,b]), saved);
   assert.throws(() => verify(a,null), /configuration-pair-required/);
   assert.throws(() => verify(a,edited(i,'298')), /live-configuration-drift/);
   assert.throws(() => verify(a,edited(i,299)), /configuration-file-identity/);
   assert.throws(() => verify(a,edited(i,'-1')), /configuration-file-identity/);
   b.host.binary.sha256 = '9'.repeat(64);
   assert.throws(() => verify(a,b), /changed-bracket/);
 }
 for (const value of [undefined, '3'.repeat(64), '', null]) {
   const a = edited(7,'301');
   const row = Object.values(a.host.sourceGraph)[0];
   if (value === undefined) delete row.xattrsSha256;
   else row.xattrsSha256 = value;
   a.host.sourceGraphSha256 = hash(JSON.stringify(a.host.sourceGraph));
   assert.throws(() => verify(a,structuredClone(a)), /configuration/);
 }
 for (const i of [0,1,2,3,4,5,8,'sha256']) {
   const a = edited(i,i === 'sha256' ? '5'.repeat(64) : i < 2 ? '71' : 71);
   assert.throws(() => verify(a,structuredClone(a)), /configuration/);
 }
});

test('access metadata is required only for the pinned graph paths in the fixed reader', () => {
 const capture = "rows[path]=record(path); raw[path]=open(path,'rb').read()";
 const code = includePinnedAccessMetadata(Buffer.from('def visit(path):\n    if path:\n        ' + capture)).toString();
 assert.match(code,/os\.getxattr\(fd,acl\)/);
 assert.match(code,/os\.listxattr\(fd\)/);
 assert.match(code,/error\.errno!=errno\.ENODATA: raise/);
 assert.match(code,/metadata-read-drift/);
 assert.throws(() => includePinnedAccessMetadata(Buffer.from(capture+capture)), /exact-host-graph-reader/);
 assert.throws(() => includePinnedAccessMetadata(Buffer.from('')), /exact-host-graph-reader/);
});
