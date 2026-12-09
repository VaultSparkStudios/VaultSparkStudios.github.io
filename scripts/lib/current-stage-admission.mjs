// Current website release evidence is a separately named, fixed producer path.
// Historical policy records and validators are selected only by their own scopes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {validateCurrentNativeDescriptorShape,validateCurrentProductionDescriptorShape} from './current-stage-native-contract.mjs';
export const CURRENT_ADMISSION_SCOPE='s419-current-stage-admission-v1';
export const CURRENT_NATIVE_SCOPE='s419-current-existing-actor-pair-v1';
export const CURRENT_PROTECTED_SCOPE='s419-current-protected-observer-v1';
export const CURRENT_RUNTIME_PREFIX='.cache/S419/current-stage-runtime/';
export const CURRENT_PRESERVATION_SCOPE='s419-website-owned-preservation-v1';
export const CURRENT_PRESERVATION_FLAGS=Object.freeze(['currentRootReviewedSourceGraphPreserved','reviewedHistoricalTransitionVerified','currentReviewedCandidatePreserved','websiteDependencyWorkloadsPreserved','currentOwnedFixtureDataPolicyBinaryPreserved','currentRootReviewedSnapshotPreserved','fourOwnedFixturesUnchanged','observedAuthIdentityAndApplicationStatePreserved','rlsAclRolesPoliciesCatalogUnchanged','gatewayConfigurationMetadataUnchanged','exactNewStaticInventoryVerified']);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const need=(v,c)=>{if(!v)throw Error('current-stage-admission:'+c);};
const keys=(v,k,c)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...k].sort().join('|'),c);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
/** Separate current projection. Never asserts preservation of unrelated host projects. */
export function validateCurrentPreservationProjection(p){
 keys(p,['scope','baselineReceiptSha256','preservationSourceSha256','guardResults','historicalGlobalConfigurationUnchanged','historicalEvidenceBytesPreserved','nativeAcceptance','publicAuthAcceptance','globalWorkloadPreservationClaimed','workloadObservations'],'website-preservation-fields');
 need(p.scope===CURRENT_PRESERVATION_SCOPE&&hash(p.baselineReceiptSha256)&&hash(p.preservationSourceSha256),'website-preservation-scope');
 keys(p.guardResults,CURRENT_PRESERVATION_FLAGS,'website-preservation-guards');for(const k of CURRENT_PRESERVATION_FLAGS)need(p.guardResults[k]===true,'website-guard-'+k);
 need(p.globalWorkloadPreservationClaimed===false&&p.historicalGlobalConfigurationUnchanged===false&&p.historicalEvidenceBytesPreserved===true&&p.nativeAcceptance===false&&p.publicAuthAcceptance===false,'website-preservation-nonclaims');
 keys(p.workloadObservations,['beforeAllSha256','afterAllSha256','beforeForeignSha256','afterForeignSha256'],'website-foreign-observations');need(Object.values(p.workloadObservations).every(hash),'website-observation-hashes');return p;
}
export function validateCurrentProtectedDescriptorShape(d){
 keys(d,['file','sha256','dependencyRows','scope','protocol','actualRelationCount','actualRelationManifestSha256','backendSourceClosureSha256','workerVersionId','workerResourcesSha256'],'protected-fields');
 need(d.file==='scripts/lib/current-stage-install-observer.mjs'&&d.scope===CURRENT_PROTECTED_SCOPE&&d.protocol==='isolated-staging-current-protected-observer-v1','protected-fixed-producer');
 need(d.workerVersionId==='d7429155-5f3a-4041-9d30-5ec2b3f1d419'&&[d.sha256,d.actualRelationManifestSha256,d.backendSourceClosureSha256,d.workerResourcesSha256].every(hash),'protected-bindings');
 need(Number.isInteger(d.actualRelationCount)&&d.actualRelationCount>0&&d.actualRelationCount<=512,'protected-relation-bound');
 validateRows(d);return d;
}
function validateRows(d){
 need(Array.isArray(d.dependencyRows)&&d.dependencyRows.length>0&&d.dependencyRows.length<=512,'source-row-bound');
 const seen=new Set();
 for(const r of d.dependencyRows){keys(r,['file','sha256'],'source-row');need(typeof r.file==='string'&&hash(r.sha256)&&!seen.has(r.file),'unique-source-row');seen.add(r.file);}
 need(d.dependencyRows.some(r=>r.file===d.file&&r.sha256===d.sha256),'whole-producer-body');
}
export function validateCurrentAdmissionShape(v){
 keys(v,['schemaVersion','scope','nativeProducer','protectedObserver',...(Object.hasOwn(v||{},'productionPostflightProducer')?['productionPostflightProducer']:[])],'admission-fields');
 need(v.schemaVersion===1&&v.scope===CURRENT_ADMISSION_SCOPE,'admission-scope');
 validateCurrentNativeDescriptorShape(v.nativeProducer);validateCurrentProtectedDescriptorShape(v.protectedObserver);
 need(v.nativeProducer.workerVersionId===v.protectedObserver.workerVersionId&&v.nativeProducer.workerResourcesSha256===v.protectedObserver.workerResourcesSha256,'same-worker-resources');
 need(v.nativeProducer.preservationRelationCount===v.protectedObserver.actualRelationCount&&v.nativeProducer.preservationManifestSha256===v.protectedObserver.actualRelationManifestSha256,'same-current-catalog');
 // Production can only select its separately fixed, reviewed factory. No caller path.
 if(v.productionPostflightProducer){validateCurrentProductionDescriptorShape(v.productionPostflightProducer);validateRows(v.productionPostflightProducer);}
 return v;
}
function owned(root,file){
 need(typeof file==='string'&&!path.isAbsolute(file)&&!file.includes('\\')&&file.split('/').every(p=>p&&p!=='.'&&p!=='..'),'owned-source-path');
 let p=root;for(const part of file.split('/')){p=path.join(p,part);need(!fs.lstatSync(p).isSymbolicLink(),'source-link');}
 const st=fs.lstatSync(p);need(st.isFile()&&st.nlink===1&&st.size<=16777216,'source-file-bound');return fs.readFileSync(p);
}
export function verifyCurrentProducerSource(root,d){
 validateRows(d);const names=new Set(d.dependencyRows.map(r=>r.file));
 for(const row of d.dependencyRows){const ops='../vaultspark-studio-ops/';
  const raw=row.file.startsWith(ops+'scripts/')?owned(path.resolve(root,ops),row.file.slice(ops.length)):owned(root,row.file);
  need(sha(raw)===row.sha256,'producer-source-drift');
  if(!/\.(?:mjs|cjs|js|ts)$/.test(row.file))continue;
  const text=raw.toString().replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
  for(const m of text.matchAll(/(?:from\s*|import\s*\(?\s*|require\s*\(\s*)['"](\.[^'"]+)['"]/g)){
   const child=path.posix.normalize(path.posix.join(path.posix.dirname(row.file),m[1]));need(names.has(child),'relative-import-not-pinned');
  }
 }
 return d;
}
