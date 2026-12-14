// Pure exact current scope only. Validation is NOT an execution attestation;
// the source-pinned factory's single-use capability remains required by publisher.
import crypto from 'node:crypto';
export const CURRENT_NATIVE_SCOPE='s419-current-existing-actor-pair-v1';
export const CURRENT_PRODUCTION_SCOPE='s419-current-production-postflight-v1';
export const CURRENT_AUTH_READINESS = Object.freeze(['existing-authorized-actor','existing-authorized-manual-passkey','existing-authorized-manual-totp']);
export const CURRENT_AUTH_CEREMONIES = Object.freeze(['headless-totp','headed-manual-passkey','headed-manual-totp']);
const W='d7429155-5f3a-4041-9d30-5ec2b3f1d419',REPO='VaultSparkStudios/VaultSparkStudios.github.io';
const need=(v,c)=>{if(!v)throw Error('current-native:'+c);};
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const keys=(v,k,c)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...k].sort().join('|'),c);
const required=['observer','controls','browser-runtime','launcher','manual','factory','callback-boundaries','contract','entry'].map(n=>'scripts/lib/current-stage-native-'+n+'.mjs').concat(['scripts/lib/current-stage-install-runtime.mjs']);
export function validateCurrentNativeDescriptorShape(d){
 keys(d,['schemaVersion','scope','file','sha256','exportName','assertExportName','dependencyRows','workerVersionId','workerResourcesSha256','preservationRelationCount','preservationManifestSha256'],'descriptor-fields');
 need(d.schemaVersion===1&&d.scope===CURRENT_NATIVE_SCOPE&&d.file==='scripts/lib/current-stage-native-factory.mjs'&&d.exportName==='executeCurrentStageNativePair'&&d.assertExportName==='consumeCurrentStageNativePair','descriptor-fixed');
 need(Number.isSafeInteger(d.preservationRelationCount)&&d.preservationRelationCount>0&&d.preservationRelationCount<=512&&hash(d.preservationManifestSha256),'descriptor-current-manifest');
 need(d.workerVersionId===W&&hash(d.sha256)&&hash(d.workerResourcesSha256),'descriptor-worker-hashes');
 need(Array.isArray(d.dependencyRows)&&d.dependencyRows.length>0&&d.dependencyRows.length<=512,'descriptor-closure-bound');const seen=new Set();
 for(const r of d.dependencyRows){keys(r,['file','sha256'],'descriptor-row');const p='../vaultspark-studio-ops/scripts/';const file=typeof r.file==='string'&&r.file.startsWith(p)?'scripts/'+r.file.slice(p.length):r.file;
  need(typeof file==='string'&&!file.includes('\\')&&!file.startsWith('/')&&!/^[a-z]:/i.test(file)&&file.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!seen.has(r.file)&&hash(r.sha256),'descriptor-path-hash');seen.add(r.file);
 }
 for(const f of required)need(seen.has(f),'descriptor-required-source');need(d.dependencyRows.some(r=>r.file===d.file&&r.sha256===d.sha256),'descriptor-whole-factory');return d;
}
export function validateCurrentStageNative(v,installation,frozen,descriptor){
 const d=validateCurrentNativeDescriptorShape(descriptor);
 need(Buffer.byteLength(JSON.stringify(v))<=16384,'projection-bound');
 keys(v,['schemaVersion','scope','repository','environment','session','sourceCommit','sourceTreeSha','verifierContractSha256','stageSealSha256','installReceiptSha256','postReceiptSha256','stageManifestSha256','workerVersion','workerResourcesSha256','sourceSnapshotSha256','stageInputInventorySha256','executionDescriptorSha256','startedAt','finishedAt','sameSubjectVerified','cleanupComplete','preservationRelationCount','preservationManifestSha256','cases','productionNativePending','productionIdentityVerified','fullReleaseAccepted','newWebsiteProfileClaimed','sharedIdentitySignupClaimed','signatureCryptographicallyVerifiedByHarness','nativeIssuanceServerRequestsObserved',...(Object.hasOwn(v||{},'ceremonyMode')?['ceremonyMode']:[])],'projection-fields');
 need(!Object.hasOwn(v,'ceremonyMode')||CURRENT_AUTH_CEREMONIES.includes(v.ceremonyMode),'projection-ceremony-mode');
 need(v.schemaVersion===1&&v.scope===CURRENT_NATIVE_SCOPE&&v.repository===REPO&&v.environment==='staging'&&v.session===419,'projection-fixed');
 for(const k of ['sourceCommit','sourceTreeSha','verifierContractSha256'])need(v[k]===frozen[k]&&installation[k]===frozen[k],'projection-source');
 need(/^[a-f0-9]{40}$/.test(v.sourceCommit)&&/^[a-f0-9]{40}$/.test(v.sourceTreeSha)&&hash(v.verifierContractSha256),'source-shapes');
 need(v.preservationRelationCount===d.preservationRelationCount&&v.preservationManifestSha256===d.preservationManifestSha256,'actual-current-manifest');
 const r=installation.receipt;need(r?.schemaVersion==='1.1','fresh-schema11-required');
 need(v.stageSealSha256===r.stageVariant.sealSha256&&v.stageManifestSha256===r.stageVariant.rawManifestSha256&&v.stageInputInventorySha256===r.stageVariant.fullInventorySha256&&v.sourceSnapshotSha256===r.lineage.sourceSnapshotSha256,'installation-inventories');
 need(v.installReceiptSha256===r.installationEvidence.installReceiptSha256&&v.postReceiptSha256===r.installationEvidence.postReceiptSha256&&v.workerVersion===r.installationEvidence.workerVersionId&&v.workerVersion===W,'installation-actual-proofs');
 for(const k of ['stageSealSha256','installReceiptSha256','postReceiptSha256','stageManifestSha256','workerResourcesSha256','sourceSnapshotSha256','stageInputInventorySha256','executionDescriptorSha256'])need(hash(v[k]),'projection-hashes');
 need(v.workerResourcesSha256===d.workerResourcesSha256&&v.executionDescriptorSha256===sha(d),'exact-execution-descriptor');
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
 need(date(v.startedAt)&&date(v.finishedAt)&&Date.parse(v.startedAt)>=Date.parse(r.installationEvidence.postObservedAt)&&Date.parse(v.finishedAt)>=Date.parse(v.startedAt)&&Date.parse(v.finishedAt)<=Date.now(),'actual-times');
 need(v.sameSubjectVerified===true&&v.cleanupComplete===true&&v.productionNativePending===true&&v.productionIdentityVerified===false&&v.fullReleaseAccepted===false&&v.newWebsiteProfileClaimed===false&&v.sharedIdentitySignupClaimed===false&&v.signatureCryptographicallyVerifiedByHarness===false&&v.nativeIssuanceServerRequestsObserved===false,'nonclaims-and-cleanup');
 need(Array.isArray(v.cases)&&v.cases.length===2,'pair-required');let end=Date.parse(v.startedAt);const receipts=new Set(),outcomes=new Set();
 for(const [i,c]of v.cases.entries()){
  keys(c,['audience','intent','startedAt','finishedAt','receiptSha256','safeOutcomeSha256','positiveUiPassed','ordinaryLogoutVerified','callbackBoundariesVerified','controlsVerified','authenticatedProbeVerified','accountChoiceVerified','newDropdownLogoutVerified'],'case-fields');
  need(c.audience===['member','investor'][i]&&c.intent==='signin'&&date(c.startedAt)&&date(c.finishedAt)&&Date.parse(c.startedAt)>=end&&Date.parse(c.finishedAt)>=Date.parse(c.startedAt)&&Date.parse(c.finishedAt)<=Date.parse(v.finishedAt),'case-order-time');end=Date.parse(c.finishedAt);
  need(hash(c.receiptSha256)&&hash(c.safeOutcomeSha256),'case-hashes');receipts.add(c.receiptSha256);outcomes.add(c.safeOutcomeSha256);
  for(const k of ['positiveUiPassed','ordinaryLogoutVerified','callbackBoundariesVerified','controlsVerified','authenticatedProbeVerified','accountChoiceVerified','newDropdownLogoutVerified'])need(c[k]===true,'actual-case-'+k);
 }
 need(receipts.size===2&&outcomes.size===2,'distinct-cases');return v;
}
export function validateCurrentProductionDescriptorShape(d){
 keys(d,['schemaVersion','scope','file','sha256','exportName','assertExportName','dependencyRows'],'production-descriptor-fields');
 need(d.schemaVersion===1&&d.scope===CURRENT_PRODUCTION_SCOPE&&d.file==='scripts/lib/current-stage-native-production.mjs'&&d.exportName==='executeCurrentProductionNativePostflight'&&d.assertExportName==='consumeCurrentProductionNativePostflight'&&hash(d.sha256),'production-descriptor-fixed');
 need(Array.isArray(d.dependencyRows)&&d.dependencyRows.length>0&&d.dependencyRows.length<=512,'production-descriptor-closure');const seen=new Set();
 for(const r of d.dependencyRows){keys(r,['file','sha256'],'production-descriptor-row');const prefix='../vaultspark-studio-ops/scripts/';const file=typeof r.file==='string'&&r.file.startsWith(prefix)?'scripts/'+r.file.slice(prefix.length):r.file;need(typeof file==='string'&&!file.startsWith('/')&&!file.includes('\\')&&!/^[a-z]:/i.test(file)&&file.split('/').every(p=>p&&p!=='.'&&p!=='..')&&!seen.has(r.file)&&hash(r.sha256),'production-descriptor-path-hash');seen.add(r.file);}
 for(const f of [...required,d.file,'scripts/lib/production-postflight.mjs','scripts/build-identity-migration-receipt.mjs','scripts/build-release-proof.mjs'])need(seen.has(f),'production-required-source');need(d.dependencyRows.some(r=>r.file===d.file&&r.sha256===d.sha256),'production-whole-body');return d;
}
