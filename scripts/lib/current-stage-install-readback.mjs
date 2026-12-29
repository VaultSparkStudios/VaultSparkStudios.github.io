// Only GET/API and owned-host reads. No credentials resolved on import.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {ROOT,PREFIX,WORKER,WORKER_VERSION,hash,digest,canonical,need,readOwned,readRef,assertSourceRows} from './current-stage-install-contract.mjs';

const MODULE_ROUTE = `workers/${WORKER}/versions/${WORKER_VERSION}?include=modules,sourcemaps`;

// The pinned module and its source map can take longer to transfer than the
// metadata. Require actual progress within each 15 seconds, with a hard stop
// at 45 seconds. All metadata requests retain their original 15-second limit.
export function workerReadWindow(route) {
  const modules = route === MODULE_ROUTE;
  const controller = new AbortController();
  const expire = code => controller.abort(Error('current-stage-install:' + code));
  const stalled = () => expire(modules ? 'worker-modules-stalled' : 'worker-metadata-timeout');
  let idle = setTimeout(stalled, 15_000);
  const total = modules ? setTimeout(() => expire('worker-modules-timeout'), 45_000) : null;
  return {
    signal: controller.signal,
    progress(bytes) {
      if (modules && bytes > 0 && !controller.signal.aborted) {
        clearTimeout(idle);
        idle = setTimeout(stalled, 15_000);
      }
    },
    close() {
      clearTimeout(idle);
      if (total) clearTimeout(total);
    }
  };
}

export async function readWorkerEnvelope(response, transfer) {
  need(response.body, 'worker-get-status');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      transfer.signal.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      need(size <= 8 * 1024 * 1024, 'worker-response-bound');
      if (!value.byteLength) continue;
      transfer.progress(value.byteLength);
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  transfer.signal.throwIfAborted();
  const json = JSON.parse(Buffer.concat(chunks));
  need(response.ok && json?.success === true && json.result, 'worker-get-status');
  return json.result;
}

export async function readCurrentWorker(descriptor){
 const {withDeployEnv}=await import(pathToFileURL(path.resolve(ROOT,'../vaultspark-studio-ops/scripts/lib/cf-deploy.mjs')).href);
 const expected=JSON.parse(readRef(descriptor.workerActivation)),qualification=JSON.parse(readRef(descriptor.workerQualification));
 need(expected.verdict==='PASS_CURRENT_STAGING_WORKER_ONLY'&&expected.activeCandidate===WORKER_VERSION&&expected.immutableVersionModuleProofs===true&&expected.qualificationSha256===descriptor.workerQualification.sha256&&qualification.version===WORKER_VERSION,'actual-worker-proof');
 const sourcePreparationRaw=readOwned('.cache/s436/role-renewal-measured/worker/PREPARATION.json');need(hash(sourcePreparationRaw)===qualification.preparationSha256,'actual-worker-upload-preparation');const sourcePreparation=JSON.parse(sourcePreparationRaw);for(const r of sourcePreparation.sourceRows)need(hash(readOwned(r.file))===r.sourceSha256,'current-G-worker-original-source-byte-association');for(const r of sourcePreparation.generatedDependencies)need(hash(readOwned(r.file))===r.sha256,'qualified-worker-generated-input-bytes');
 return withDeployEnv('website-current-install-worker-readonly',async env=>{
  async function get(route) {
    const transfer = workerReadWindow(route);
    try {
      const response = await fetch('https://api.cloudflare.com/client/v4/accounts/2d737158a4dde61a7a476a9fda51af2f/workers/' + route, {
        redirect: 'error', headers: {Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN}, signal: transfer.signal
      });
      return await readWorkerEnvelope(response, transfer);
    } catch (error) {
      // A streaming fetch can replace the original reason with AbortError.
      transfer.signal.throwIfAborted();
      throw error;
    } finally { transfer.close(); }
  }
  const before=await get('scripts/'+WORKER+'/deployments'),version=await get('scripts/'+WORKER+'/versions/'+WORKER_VERSION),settings=await get('scripts/'+WORKER+'/settings'),bytes=await get(MODULE_ROUTE);
  const active=before.deployments?.[0]?.versions;need(active?.length===1&&active[0].version_id===WORKER_VERSION&&active[0].percentage===100,'sole-current-worker-100');need(bytes.id===WORKER_VERSION&&bytes.modules?.length===2,'immutable-response-identity');let total=0;const modules=bytes.modules.map(m=>{need(['security-headers-worker.js','security-headers-worker.js.map'].includes(m.name),'immutable-module-name');const b=Buffer.from(m.content_base64,'base64');need(b.toString('base64')===m.content_base64&&b.length>0&&(total+=b.length)<=4194304,'immutable-module-bound');return{file:m.name,bytes:b.length,sha256:hash(b)};}).sort((a,b)=>a.file.localeCompare(b.file));
  need(digest(version)===digest(expected.stageSnapshot.version)&&digest(settings)===digest(expected.stageSnapshot.settings)&&digest(modules)===digest(qualification.moduleRows),'same-actual-immutable-version-code-resources');
  const after=await get('scripts/'+WORKER+'/deployments');need(canonical(before)===canonical(after),'worker-observation-bracket');return{observedAt:new Date().toISOString(),workerVersionId:WORKER_VERSION,resourcesSha256:digest(version.resources),versionSha256:digest(version),settingsSha256:digest(settings),moduleInventorySha256:digest(modules),moduleRows:modules,bindingsSha256:digest(version.resources.bindings),currentActualVersionAndModuleBytesObserved:true};
 });
}
export function scopeCurrentHostReadback(raw, roots) {
  const allowed = [...new Set(roots)];
  need(allowed.length >= 1 && allowed.length <= 2 && allowed.every(root => typeof root === 'string' && /^\/opt\/studio\/staging\/website-variant-S[1-9]\d*-[a-f0-9]{24}$/.test(root)), 'reviewed-owned-static-roots');
  const source = raw.toString('utf8');
  const legacyGuard = "re.fullmatch(r'/opt/studio/staging/website-variant-S420-[a-f0-9]{24}',root)";
  need(Buffer.from(source).equals(raw) && source.split(legacyGuard).length === 2, 'exact-historical-static-root-guard');
  return Buffer.from(source.replace(legacyGuard, `root in ${JSON.stringify(allowed)}`));
}

export async function readCurrentHost(descriptor,retainedRoot=null,expectedRoot=null){
 const backend=JSON.parse(readRef(descriptor.backendProof));need(backend.transport?.ok&&backend.value?.result==='successor-active-source-readback-passed','actual-backend-install-proof');
 const file=PREFIX+'current-host-readback.py',row=descriptor.sourceRows.find(r=>r.file===file);need(row,'source-admitted-current-payload');
 let code = readRef(row);
 if (descriptor.schemaVersion === 2) {
  const predecessor = JSON.parse(readRef(descriptor.predecessorNativeReceipt));
  const predecessorRoot = predecessor.deploy?.remoteRoot;
  const activeRoot = expectedRoot ?? predecessorRoot;
  need(retainedRoot === null || retainedRoot === predecessorRoot, 'same-reviewed-retained-static-root');
  need(typeof activeRoot === 'string' && (activeRoot === predecessorRoot || activeRoot.startsWith(`/opt/studio/staging/website-variant-S${descriptor.operationalLock.sessionId}-`)), 'admitted-static-root-session');
  code = scopeCurrentHostReadback(code, [activeRoot, ...(retainedRoot === null ? [] : [retainedRoot])]);
  code = includePinnedAccessMetadata(code);
 }
 const {hetznerSsh}=await import(pathToFileURL(path.resolve(ROOT,'../vaultspark-studio-ops/scripts/lib/hetzner-ssh.mjs')).href);
 const command="python3 -B -c 'import json,base64,sys,io;raw=sys.stdin.buffer.read(16777217);assert len(raw)<=16777216;p=json.loads(raw.decode(\"utf-8\"));sys.stdin=io.TextIOWrapper(io.BytesIO(json.dumps(p[\"request\"]).encode(\"utf-8\")),encoding=\"utf-8\");exec(compile(base64.b64decode(p[\"code\"],validate=True),\"<current-owned-install-readback>\",\"exec\"))'";
 const response=hetznerSsh(command,{input:JSON.stringify({code:code.toString('base64'),request:{action:'current-read-only-owned-host-snapshot',backendContainerId:backend.value.createdId,retainedRoot}}),timeoutMs:180000});need(response.ok,'current-host-read-only-transport');const envelope=JSON.parse(response.out);need(envelope.kind==='current-stage-install-host-metadata-v1'&&envelope.bytes>0&&envelope.bytes<=16777216,'host-metadata-envelope');const bytes=Buffer.from(envelope.base64,'base64');need(bytes.length===envelope.bytes&&hash(bytes)===envelope.sha256,'exact-host-metadata-envelope');const host=JSON.parse(bytes);need(host.rawUserDataReturned===false&&host.providerChangesIssued===false&&host.applicationHttpRequests===0,'host-read-only');
 const actual=host.backend.sourceRows,expected=backend.value.sourceRows;assertCurrentBackendSourceRows(actual,expected);const plan=JSON.parse(readRef(descriptor.backendPlan)),independentRaw=readRef(descriptor.backendIndependent),independent=JSON.parse(independentRaw);need(independent.planSha256===descriptor.backendPlan.sha256&&independent.resultSha256===descriptor.backendProof.sha256,'actual-independent-backend-result-plan');assertBackendAssociation(host,backend.value,plan,independent.value);for(const slug of['ask-ignis','semantic-search','eternal-intelligence'])need(plan.compiled[slug].sourceSha256===hash(readOwned('supabase/functions/'+slug+'/index.ts')),'current-G-backend-original-source-bytes');for(const slug of ['ask-ignis','semantic-search','eternal-intelligence'])need(actual.some(r=>r.file===slug+'/index.ts'&&r.sha256===plan.compiled[slug].sha256),'current-three-compiled-source');
 assertWebsiteDependencies(host,plan,backend.value,independent.value,readAuthDependencySuccessor(descriptor));
 return host;
}
export function assertCurrentBackendSourceRows(actual,expected){
 const sorted=rows=>{need(Array.isArray(rows)&&rows.length>0&&rows.length<256,'backend-source-row-bound');const seen=new Set();
  for(const r of rows){need(r&&Object.keys(r).sort().join('|')==='bytes|file|mode|sha256'&&typeof r.file==='string'&&!r.file.includes('\\')&&!r.file.startsWith('/')&&r.file.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!seen.has(r.file),'backend-source-row-path');seen.add(r.file);
   need(Number.isSafeInteger(r.bytes)&&r.bytes>=0&&Number.isInteger(r.mode)&&r.mode>=0&&r.mode<=0o777&&/^[a-f0-9]{64}$/.test(r.sha256),'backend-source-row-values');}
  return [...rows].sort((a,b)=>a.file<b.file?-1:a.file>b.file?1:0);};
 need(canonical(sorted(actual))===canonical(sorted(expected)),'current-backend-exact-installed-source');return true;
}
export function assertBackendAssociation(host,result,plan,independent){need(independent.result==='independent-installed-preservation-pass'&&independent.createdId===result.createdId&&canonical(host.backend.container)===canonical(independent.container),'actual-independent-backend-container-config-mount-network');need(host.gateway.sha256===result.kongSha256&&host.gateway.sha256===independent.kong.sha256,'actual-reviewed-backend-gateway');const id=host.gateway.identity;need(id[1]===String(independent.kong.inode)&&id[3]===independent.kong.uid&&id[4]===independent.kong.gid&&(id[2]&0o777)===independent.kong.mode,'actual-reviewed-gateway-file-identity');need(host.backend.networkInternal===true&&host.backend.networkId===plan.predecessor.snapshot.networkId,'actual-reviewed-backend-internal-network');const expectedAlias='selected13-successor-'+plan.operation.slice(0,16),owners=host.workloads.all.filter(r=>Object.values(r.networks).some(n=>(n.Aliases||[]).includes(expectedAlias)));need(owners.length===1&&owners[0].id===result.createdId,'only-owned-backend-gateway-alias');const tuple=plan.reviewedRoleTuple;for(const[name,key]of[['SUPABASE_ANON_KEY','anonSha256'],['SUPABASE_SERVICE_ROLE_KEY','serviceSha256']])need(host.backend.roleSlots.filter(r=>r.name===name).length===1&&host.backend.roleSlots.find(r=>r.name===name).sha256===tuple[key],'actual-reviewed-backend-role-tuple');need(independent.roleTupleMatched===true&&independent.authFlagsPreserved===true&&independent.modelKeys===false,'independent-backend-containment');return true;}
export async function currentReadback(descriptor,{expectedRoot=null,retainedRoot=null}={}){assertSourceRows(descriptor.sourceRows);const workerBefore=await readCurrentWorker(descriptor),host=await readCurrentHost(descriptor,retainedRoot,expectedRoot),workerAfter=await readCurrentWorker(descriptor);need(canonical({...workerBefore,observedAt:null})===canonical({...workerAfter,observedAt:null}),'outer-worker-bracket');if(expectedRoot)need(host.origin.root===expectedRoot,'actual-native-installed-root');assertSourceRows(descriptor.sourceRows);return{capturedAt:new Date().toISOString(),host,worker:workerAfter};}
export const WEBSITE_NETWORK='website-stage-data-private';
export const WEBSITE_PRESERVATION_SCOPE='s419-website-owned-preservation-v1';
export const AUTH_DEPENDENCY_SUCCESSOR_FILE=PREFIX+'AUTH_DEPENDENCY_SUCCESSOR.json';
const hash64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);

function readAuthDependencySuccessor(descriptor){
 const row=descriptor.sourceRows.find(item=>item.file===AUTH_DEPENDENCY_SUCCESSOR_FILE);
 if(!row)return null;
 const policy=JSON.parse(readOwned('config/isolated-staging-admission.json')).currentStage;
 for(const role of ['nativeProducer','protectedObserver','productionPostflightProducer']){
  need(policy[role]?.dependencyRows?.some(item=>item.file===row.file&&item.sha256===row.sha256),'auth-successor-canonical-source-pin');
 }
 const proof=JSON.parse(readRef(row));
 const repair=JSON.parse(readRef(proof.issuerRepair)),issuer=JSON.parse(readRef(proof.independentIssuerRead));
 const previous=JSON.parse(readRef(proof.previousReadback)),successor=JSON.parse(readRef(proof.exactSuccessorReadback));
 need(repair.applied===true&&repair.stageAuthHealthy===true&&repair.anonymousAskDenied===true&&repair.newIssuerMatchesExistingVerifier===true,'auth-successor-approved-repair-evidence');
 need(issuer.mutation===false&&issuer.explicitIssuerMatchesConfiguredHs256Consumer===true&&issuer.gatewayRequiresExpiry===true&&issuer.gatewayUsesIssuerClaim===true,'auth-successor-independent-issuer-evidence');
 need(repair.authBefore===proof.before?.id&&repair.authAfter===proof.after?.id&&issuer.authId===repair.authAfter&&repair.composeAfterSha256===issuer.authComposeSha256&&repair.gatewaySha256===proof.gatewaySha256&&issuer.gatewaySha256===proof.gatewaySha256,'auth-successor-repair-correlation');
 need(previous.host?.workloads?.owned?.auth?.id===proof.before.id&&previous.host.workloads.owned.auth.configSha256===proof.before.configSha256,'auth-successor-recorded-preimage');
 need(successor.host?.rawUserDataReturned===false&&successor.host.providerChangesIssued===false&&successor.host.workloads.owned.auth.id===proof.after.id&&digest(successor.host.workloads.owned.auth)===proof.after.rowSha256,'auth-successor-recorded-postimage');
 return proof;
}

/** Require the original participant set, with one exact reviewed Auth successor when present. */
export function assertWebsiteDependencies(host,plan,result,independent,authSuccessor=null){
 need(plan.operation===result.operation&&result.createdId===independent.createdId&&independent.result==='independent-installed-preservation-pass','website-dependency-owned-operation');
 const expected=new Map(plan.predecessor.snapshot.containers.filter(r=>r.networks.includes(WEBSITE_NETWORK)).map(r=>[r.id,r]));
 need(!expected.has(result.createdId),'new-owned-backend-identity');expected.set(result.createdId,independent.container);
 if(authSuccessor){
  const {before,after}=authSuccessor;
  need(authSuccessor.schemaVersion===1&&authSuccessor.scope==='s427-website-owned-auth-dependency-successor-v1'&&authSuccessor.backendOperation===plan.operation&&authSuccessor.networkId===plan.predecessor.snapshot.networkId&&authSuccessor.gatewaySha256===host.gateway?.sha256,'auth-successor-stage-binding');
  need(hash64(before?.id)&&hash64(before.configSha256)&&hash64(after?.id)&&hash64(after.configSha256)&&hash64(after.rowSha256),'auth-successor-identity-rows');
  const original=expected.get(before.id),auth=host.workloads.owned.auth;
  need(original?.name==='/website-stage-data-auth-1'&&original.configSha256===before.configSha256&&original.running===true,'auth-successor-exact-original-service');
  need(after.name===original.name&&after.image===original.image&&after.running===true&&!expected.has(after.id),'auth-successor-exact-replacement-service');
  need(auth?.id===after.id&&digest(auth)===after.rowSha256,'auth-successor-exact-runtime-row');
  expected.delete(before.id);
  expected.set(after.id,after);
 }
 const all=host.workloads.all;need(Array.isArray(all)&&new Set(all.map(r=>r.id)).size===all.length,'website-all-observation-unique');
 const participants=all.filter(r=>Object.hasOwn(r.networks,WEBSITE_NETWORK)).sort((a,b)=>a.id.localeCompare(b.id));
 need(canonical(participants.map(r=>r.id))===canonical([...expected.keys()].sort()),'website-exact-participant-set');
 for(const row of participants){const old=expected.get(row.id);for(const k of ['configSha256','name','image','running'])need(row[k]===old[k],'website-dependency-'+k+'-'+row.id.slice(0,12));}
 for(const name of ['db','auth','rest','gateway']){const row=host.workloads.owned[name];need(row&&expected.has(row.id)&&canonical(row)===canonical(participants.find(r=>r.id===row.id)),'website-four-owned-dependencies');}
 const n=host.websiteNetwork;need(n&&n.definition?.Name===WEBSITE_NETWORK&&n.definition.Id===plan.predecessor.snapshot.networkId&&n.definition.Internal===true,'website-exact-internal-network');
 need(n.containers&&typeof n.containers==='object'&&!Array.isArray(n.containers),'website-network-endpoint-map');
 const active=participants.filter(r=>r.networks[WEBSITE_NETWORK].EndpointID);
 need(canonical(Object.keys(n.containers).sort())===canonical(active.map(r=>r.id).sort()),'website-exact-active-endpoints');
 for(const row of participants){const net=row.networks[WEBSITE_NETWORK];need(net.NetworkID===n.definition.Id,'website-participant-network-id');if(!net.EndpointID){need(row.running===false,'website-running-endpoint-missing');continue;}const endpoint=n.containers[row.id];need(row.running===true&&endpoint.Name===row.name.slice(1)&&endpoint.EndpointID===net.EndpointID&&endpoint.MacAddress===net.MacAddress&&endpoint.IPv4Address===(net.IPAddress?net.IPAddress+'/'+net.IPPrefixLen:'')&&endpoint.IPv6Address===(net.GlobalIPv6Address?net.GlobalIPv6Address+'/'+net.GlobalIPv6PrefixLen:''),'website-network-endpoint-correlation');}
 host.workloads.required={scope:WEBSITE_PRESERVATION_SCOPE,participants,network:n};
 return websiteDependencyDigest(host);
}
export function websiteDependencyDigest(host){
 const r=host.workloads.required;need(r?.scope===WEBSITE_PRESERVATION_SCOPE&&Array.isArray(r.participants)&&r.participants.length>0,'website-dependency-scope-required');
 need(canonical(r.participants)===canonical(host.workloads.all.filter(row=>Object.hasOwn(row.networks,WEBSITE_NETWORK)).sort((a,b)=>a.id.localeCompare(b.id)))&&canonical(r.network)===canonical(host.websiteNetwork),'website-dependency-observation-binding');
 return digest(r);
}
export function workloadObservations(before,after){
 const foreign=h=>{const ids=new Set(h.workloads.required.participants.map(r=>r.id));return h.workloads.all.filter(r=>!ids.has(r.id));};
 return{beforeAllSha256:digest(before.workloads.all),afterAllSha256:digest(after.workloads.all),beforeForeignSha256:digest(foreign(before)),afterForeignSha256:digest(foreign(after))};
}
export const INSTALL_GUARDS=Object.freeze(['workerUnchanged','websiteDependenciesUnchanged','gatewayUnchanged','databaseUnchanged','predecessorInventoryUnchanged','unrelatedCaddySourceUnchanged']);
export function assertInstallPreservation(p){
 need(p?.scope===WEBSITE_PRESERVATION_SCOPE&&p.globalWorkloadPreservationClaimed===false,'website-install-preservation-scope');
 need(Object.keys(p).sort().join('|')===['scope','guardResults','globalWorkloadPreservationClaimed','workloadObservations'].sort().join('|')&&Object.keys(p.guardResults).sort().join('|')===[...INSTALL_GUARDS].sort().join('|'),'website-install-preservation-fields');
 need(INSTALL_GUARDS.every(k=>p.guardResults[k]===true),'website-install-preservation-guards');
 need(Object.keys(p.workloadObservations).sort().join('|')===['beforeAllSha256','afterAllSha256','beforeForeignSha256','afterForeignSha256'].sort().join('|')&&Object.values(p.workloadObservations).every(hash64),'website-workload-observations');return p;
}
export function bracketFor(frozen,proof,migrationReceiptSha256){const stable={sourceCommit:frozen.sourceCommit,workerVersionId:proof.worker.workerVersionId,workerResourcesSha256:proof.worker.resourcesSha256,stageManifestSha256:null,fullInventorySha256:proof.host.staticInventory.sha256,backendSourceClosureSha256:proof.host.backend.sourceClosureSha256,migrationReceiptSha256};const manifest=proof.host.staticInventory.rows.find(r=>r.file==='api/candidate-artifact-manifest.json');need(manifest,'actual-stage-manifest-file');stable.stageManifestSha256=manifest.sha256;return{...stable,stableBracketSha256:digest({...stable,sourceGraphSha256:proof.host.sourceGraphSha256,websiteDependenciesSha256:websiteDependencyDigest(proof.host),gatewaySha256:proof.host.gateway.sha256,binarySha256:proof.host.binary.sha256,databasePolicyCatalogSha256:proof.host.database.policyCatalogSha256})};}

/**
 * These five pins identify exact absolute paths in the shared host's configuration.
 * Keep third-party service names out of public logs and the source tree. Only stat
 * mtime and ctime can differ here, and only between installation and verification.
 * The installer, the raw records and comparisons within a live pair stay strict.
 */
const timestampOnlyPathPins = new Set([
  '32ed9af400192b48256975f4962b58a13dc9e27a2d23fdf50abc4efebdaf2949',
  '040714793b3c791978188df956a2479ae9e80827f93e314753c0b12eaa10b1df',
  '15799aeb92eb58078a796055f2fbb827bdc1d9f8056e01268379fdb850400592',
  '548c4303143fc0bae1071e281167264f9a1b49cdb03600e444cfe266a8be1292',
  '69e4e6e76754392a3fd67ca8854b1ab76edc8c12fa0ca889808f7c75fb435e59',
]);

// Bind extended permissions to the same file identity as the content readback.
// Only digests leave the host. Missing support and read failures stop admission.
export function includePinnedAccessMetadata(raw) {
  const source = raw.toString('utf8');
  const capture = "rows[path]=record(path); raw[path]=open(path,'rb').read()";
  need(Buffer.from(source).equals(raw) && source.split(capture).length === 2, 'exact-host-graph-reader');
  const metadata = `
        if sha(os.fsencode(path)) in ${JSON.stringify([...timestampOnlyPathPins])}:
            import errno
            fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW)
            try:
                need(identity(os.fstat(fd))==rows[path]['identity'],'metadata-open-drift')
                attrs={k:sha(os.getxattr(fd,k)) for k in os.listxattr(fd)}
                acl='system.posix_acl_access'
                try:
                    access=os.getxattr(fd,acl)
                except OSError as error:
                    if error.errno!=errno.ENODATA: raise
                    need(acl not in attrs,'acl-missing')
                else:
                    need(attrs.get(acl)==sha(access),'acl-read-drift')
                need(identity(os.fstat(fd))==rows[path]['identity']==identity(os.lstat(path)),'metadata-read-drift')
                rows[path]['xattrsSha256']=sha(canonical(attrs))
            finally: os.close(fd)`;
  return Buffer.from(source.replace(capture, capture + metadata));
}

function verifiedGraph(host) {
  const graph = host?.sourceGraph;
  need(graph && typeof graph === 'object' && !Array.isArray(graph), 'missing-configuration-graph');
  need(hash64(host.liveConfigSha256) && host.adaptedConfigSha256 === host.liveConfigSha256, 'configuration-routing');
  // The host emits sorted compact UTF-8 JSON. Locale sorting changes its digest.
  const files = Object.keys(graph).sort((a,b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  need(files.length > 0, 'empty-configuration-graph');
  const rows = files.map(file => {
    const row = graph[file], id = row?.identity;
    const pinned = timestampOnlyPathPins.has(hash(file));
    const fields = pinned ? 'identity|sha256|xattrsSha256' : 'identity|sha256';
    need(file.startsWith('/') && hash64(row?.sha256) && (!pinned || hash64(row.xattrsSha256)) &&
      Object.keys(row).sort().join('|') === fields,
      'configuration-file-fields');
    need(Array.isArray(id) && id.length === 9 &&
      [0,1,6,7].every(i => typeof id[i] === 'string' && /^(0|[1-9]\d*)$/.test(id[i])) &&
      [2,3,4,5].every(i => Number.isSafeInteger(id[i]) && id[i] >= 0) && id[8] === 1,
      'configuration-file-identity');
    return [file, {identity: id, sha256: row.sha256, ...(pinned ? {xattrsSha256:row.xattrsSha256} : {})}];
  });
  const raw = JSON.stringify(Object.fromEntries(rows));
  need(hash(raw) === host.sourceGraphSha256, 'configuration-graph-digest');
  return {files, raw};
}

export function verifiedInstallationBracket(frozen, installed, first, second, migration, expected, reason) {
  const prior = verifiedGraph(installed), fresh = verifiedGraph(first.host);
  need(installed.liveConfigSha256 === first.host.liveConfigSha256, 'installed-routing-drift');
  const original = bracketFor(frozen, first, migration);
  if (second) {
    const next = verifiedGraph(second.host);
    need(first !== second && first.host !== second.host && fresh.raw === next.raw &&
      first.host.liveConfigSha256 === second.host.liveConfigSha256, 'live-configuration-drift');
    need(canonical(original) === canonical(bracketFor(frozen, second, migration)), reason);
  }

  let bracket = original, changedFiles = 0;
  if (prior.raw !== fresh.raw) {
    need(second && JSON.stringify(prior.files) === JSON.stringify(fresh.files), 'configuration-pair-required');
    for (const file of prior.files) {
      const before = installed.sourceGraph[file], after = first.host.sourceGraph[file];
      if (canonical(before) === canonical(after)) continue;
      const identity = before.identity.slice();
      identity.splice(6, 2, after.identity[6], after.identity[7]);
      need(timestampOnlyPathPins.has(hash(file)) && before.sha256 === after.sha256 &&
        before.xattrsSha256 === after.xattrsSha256 &&
        JSON.stringify(identity) === JSON.stringify(after.identity), 'installed-configuration-drift');
      changedFiles++;
    }
    need(changedFiles > 0 && changedFiles <= timestampOnlyPathPins.size, 'configuration-change-count');
    // Compare all other components against the signed installation. No host or
    // stored proof is modified. Each live digest was checked before this step.
    const comparison = {...first, host: {...first.host, sourceGraphSha256: installed.sourceGraphSha256}};
    bracket = bracketFor(frozen, comparison, migration);
  }
  need(canonical(bracket) === canonical(expected), reason);
  return {bracket, changedFiles};
}
// End of the installed configuration comparison.
