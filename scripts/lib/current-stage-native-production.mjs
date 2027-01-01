// Separate production-only postflight. Actual branded context -> real browser
// pair -> current public builder outputs -> one-use result. Stage JSON is never
// accepted as production execution; historical signup evidence remains intact.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {execFileSync} from './safe-spawn.mjs';
import {readOwned,verifyFrozenSource,canonical,assertProductionPostflightContext,productionPostflightAuthorization,validateCurrentProductionResult} from './isolated-staging-evidence.mjs';
import {CURRENT_AUTH_CEREMONIES,CURRENT_AUTH_READINESS,CURRENT_PRODUCTION_SCOPE,validateCurrentProductionDescriptorShape} from './current-stage-native-contract.mjs';
import {executeCurrentProductionPair,consumeCurrentProductionPair,revalidateCurrentProductionPair,assertNativeExecutionEnvironment} from './current-stage-native-factory.mjs';
import {postflightHash,postflightOutputRoot,validateProductionDeployment,validateProductionPreflight,productionAuthInputReport,readProductionInventory,readProductionWorker,readProductionPages,authReadbackBudget,pauseAuthReadbackBudget,resumeAuthReadbackBudget,readProductionRouteParity} from './production-postflight.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const need=(v,c)=>{if(!v)throw Error('current-production:'+c);};
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export const CURRENT_PRODUCTION_OUTPUTS=Object.freeze(['api/identity-migration-receipt.json','api/promotion-receipt.json','api/release-proof.json']);
function verifySource(d){
 validateCurrentProductionDescriptorShape(d);
 for(const r of d.dependencyRows){const prefix='../vaultspark-studio-ops/scripts/';const raw=r.file.startsWith(prefix)?readOwned(path.resolve(ROOT,'../vaultspark-studio-ops'),'scripts/'+r.file.slice(prefix.length)):readOwned(ROOT,r.file);need(postflightHash(raw)===r.sha256,'producer-source-drift');}
}
function rawOriginal(source,file){need(CURRENT_PRODUCTION_OUTPUTS.includes(file)&&/^[a-f0-9]{40}$/.test(source),'fixed-original-public-row');const b=execFileSync('git',['show',source+':'+file],{cwd:ROOT,windowsHide:true,maxBuffer:32768});need(b.length>0&&b.length<=32768,'original-public-row-bound');const j=JSON.parse(b);need(j.publicSafe===true,'original-public-safe');return j;}
// The final report must describe the compiled application that was installed.
// The admitted staging receipt binds the exact snapshot, including this row.
export function compiledPostflightBase(frozen, snapshotSha256, snapshotBytes, reportBytes) {
  need(Buffer.isBuffer(snapshotBytes) && hash(snapshotSha256)
    && postflightHash(snapshotBytes) === snapshotSha256, 'production-snapshot-digest');
  const snapshot = JSON.parse(snapshotBytes);
  need(snapshot.schemaVersion === 1 && snapshot.scope === 's419-current-materializer-snapshot-v1'
    && /^[a-f0-9]{40}$/.test(frozen.sourceCommit) && /^[a-f0-9]{40}$/.test(frozen.sourceTreeSha)
    && hash(frozen.verifierContractSha256) && snapshot.sourceCommit === frozen.sourceCommit
    && snapshot.sourceTreeSha === frozen.sourceTreeSha
    && snapshot.verifierContractSha256 === frozen.verifierContractSha256
    && Array.isArray(snapshot.rows), 'production-snapshot-source');
  const rows = snapshot.rows.filter(row => row.file === 'api/release-proof.json');
  need(rows.length === 1 && Buffer.isBuffer(reportBytes) && reportBytes.length > 0
    && reportBytes.length <= 32768 && rows[0].bytes === reportBytes.length
    && rows[0].sha256 === postflightHash(reportBytes), 'production-snapshot-report');
  const report = JSON.parse(reportBytes);
  need(report.publicSafe === true && report.build?.sha === frozen.sourceCommit
    && report.releaseState === 'hold' && !report.productionPostflight, 'production-compiled-report');
  return report;
}
export function currentVerificationFromPair(pair,request,descriptor){
 need(pair?.scope===CURRENT_PRODUCTION_SCOPE&&pair.environment==='production'&&pair.sourceCommit===request.sourceCommit&&pair.sourceTreeSha===request.sourceTreeSha&&pair.allAffectedJourneysPassed===true&&pair.sameSubjectVerified===true&&pair.cleanupComplete===true,'actual-production-pair-required');
 need(pair.workerVersionId===request.productionDeployment.workerVersionId&&pair.applicationInventorySha256===request.productionDeployment.applicationInventorySha256&&hash(pair.backendSourceClosureSha256)&&pair.producerDescriptorSha256===postflightHash(JSON.stringify(descriptor)),'production-pair-association');
 need(pair.sharedIdentitySignupClaimed===false&&pair.newWebsiteProfileClaimed===false&&Array.isArray(pair.cases)&&pair.cases.length===2,'production-existing-actor-only');
 for(const [i,c]of pair.cases.entries()){need(c.audience===['member','investor'][i]&&c.intent==='signin','actual-affected-case');for(const k of ['positiveUiPassed','ordinaryLogoutVerified','callbackBoundariesVerified','controlsVerified','authenticatedProbeVerified','accountChoiceVerified','newDropdownLogoutVerified'])need(c[k]===true,'actual-'+k);}
 const investor=pair.cases[1],kind=investor.investorAccessKind;
 need(['admin','approved-investor'].includes(kind)&&investor.investorPrivateUiVerified===true&&investor.approvedInvestorVerified===(kind==='approved-investor'),'actual-investor-role');
 if(kind==='admin')need(investor.authenticatedAdminRouteVerified===true&&(investor.publishedBodyVerified===true||investor.publishedEmptyStateVerified===true),'actual-admin-private-route');
 if(pair.ceremonyMode!==undefined)need(CURRENT_AUTH_CEREMONIES.includes(pair.ceremonyMode),'actual-production-ceremony-mode');
 const journey={scope:CURRENT_PRODUCTION_SCOPE,environment:'production',sourceCommit:pair.sourceCommit,sourceTreeSha:pair.sourceTreeSha,sameSubjectVerified:true,cleanupComplete:true,cases:pair.cases,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,...(pair.ceremonyMode===undefined?{}:{ceremonyMode:pair.ceremonyMode})};
 const journeySha256=postflightHash(JSON.stringify(journey));
 const verification={schemaVersion:1,scope:'s419-current-production-account-verification-v1',environment:'production',sourceCommit:request.sourceCommit,sourceTreeSha:request.sourceTreeSha,runId:request.workflowRunId,runAttempt:request.workflowRunAttempt,installationPayloadSha256:request.installationPayloadSha256,verifiedAt:pair.finishedAt,journeySha256,workerVersionId:pair.workerVersionId,backendSourceClosureSha256:pair.backendSourceClosureSha256,producerDescriptorSha256:pair.producerDescriptorSha256,sameSubjectVerified:true,memberPrivateUiVerified:true,investorAccessKind:kind,investorPrivateUiVerified:true,approvedInvestorVerified:kind==='approved-investor',sdkBackendIdentityVerified:true,accountControlsVerified:true,accountChoiceVerified:true,ordinaryLogoutVerified:true,fullAuthInputClosureObserved:true,newSharedIdentityCreated:false,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false};
 return {verification,journey};
}
function ownedOutputDirectory(run){
 const directory=path.join(postflightOutputRoot(ROOT,run),'native-live');need(!fs.existsSync(directory),'owned-output-already-exists');
 let p=ROOT;for(const segment of path.relative(ROOT,directory).split(path.sep)){need(segment&&segment!=='.'&&segment!=='..','owned-output-path');p=path.join(p,segment);if(!fs.existsSync(p))fs.mkdirSync(p,{mode:0o700});const s=fs.lstatSync(p);need(s.isDirectory()&&!s.isSymbolicLink()&&!(s.fileAttributes&1024),'owned-output-link');}return directory;
}
const completed=new WeakMap();
export async function executeCurrentProductionNativePostflight(options){
 need(options&&Object.keys(options).sort().join('|')===['channel','context',...(Object.hasOwn(options,'actorReadiness')?['actorReadiness']:[])].sort().join('|')&&['chrome','msedge'].includes(options.channel),'fixed-production-input');
 const {context,channel}=options,actorReadiness=options.actorReadiness??'existing-authorized-actor';need(CURRENT_AUTH_READINESS.includes(actorReadiness),'fixed-production-readiness');assertProductionPostflightContext(context);assertNativeExecutionEnvironment();const request=context.request;
 need(request.phase==='production-postflight'&&context.installation?.stageNative?.scope==='s419-current-existing-actor-pair-v1','current-production-request-required');
 const frozen=verifyFrozenSource(ROOT,request.sourceCommit,{candidateArtifact:'compiled-build'});
 const policy=JSON.parse(readOwned(ROOT,'config/isolated-staging-admission.json')),descriptor=validateCurrentProductionDescriptorShape(policy.currentStage?.productionPostflightProducer);verifySource(descriptor);
 const builders=await import('../build-identity-migration-receipt.mjs'),proofBuilders=await import('../build-release-proof.mjs');
 need(typeof builders.deriveCurrentProductionIdentityReceipt==='function'&&typeof proofBuilders.deriveCurrentProductionPostflightProof==='function','current-public-builders-required');
 const deployment=validateProductionDeployment(request.productionDeployment,frozen.sourceCommit),run={sourceCommit:frozen.sourceCommit,runId:request.workflowRunId,runAttempt:request.workflowRunAttempt};
 const preflight=validateProductionPreflight(request.preflightProjection,run.sourceCommit,run.runId,run.runAttempt);need(preflight.sourceTreeSha===frozen.sourceTreeSha&&preflight.installationPayloadSha256===request.installationPayloadSha256&&preflight.observationPayloadSha256===context.historicalStagePreflight.observationHash,'actual-preflight-association');
 const baseProof = compiledPostflightBase(frozen, context.receipt.lineage.sourceSnapshotSha256,
   readOwned(ROOT, '.cache/S419/current-stage-install/' + frozen.sourceCommit + '/SOURCE_SNAPSHOT.json'),
   readOwned(ROOT, '.cache/S418/original-public-archive/' + frozen.sourceCommit + '/current-original-dist/api/release-proof.json', 32768));
 const directory=ownedOutputDirectory(run),startedAt=new Date().toISOString(),budget=authReadbackBudget(request.deadlineEpochMs),report=await productionAuthInputReport(ROOT,frozen.sourceCommit);
 need(postflightHash(JSON.stringify(report.rows))===deployment.authInputClosureSha256,'actual-auth-input-closure');
 const beforeWorker=await readProductionWorker(deployment,{budget}),beforePages=await readProductionPages(frozen.sourceCommit,{budget});
 for(const k of ['pagesDeploymentId','pagesDeploymentUrl','pagesMetadataSha256'])need(beforePages[k]===deployment[k],'actual-pages-association');
 await readProductionInventory(report.rows,{immutableOrigin:deployment.pagesDeploymentUrl,budget});await readProductionRouteParity(ROOT,frozen.sourceCommit,{budget});
 pauseAuthReadbackBudget(budget);
 const pairCapability=await executeCurrentProductionPair({context,channel,actorReadiness});assertProductionPostflightContext(context);verifySource(descriptor);
 resumeAuthReadbackBudget(budget);const afterWorker=await readProductionWorker(deployment,{budget}),afterPages=await readProductionPages(frozen.sourceCommit,{budget});await readProductionRouteParity(ROOT,frozen.sourceCommit,{budget});pauseAuthReadbackBudget(budget);
 need(canonical(beforeWorker)===canonical(afterWorker)&&canonical(beforePages)===canonical(afterPages),'production-resource-bracket');
 await revalidateCurrentProductionPair(pairCapability);const pair=consumeCurrentProductionPair(pairCapability);const {verification,journey}=currentVerificationFromPair(pair,request,descriptor);
 const authorization=productionPostflightAuthorization(context),association={sourceCommit:frozen.sourceCommit,sourceTreeSha:frozen.sourceTreeSha,runId:run.runId,runAttempt:run.runAttempt,installationPayloadSha256:request.installationPayloadSha256,workerVersionId:deployment.workerVersionId,backendSourceClosureSha256:verification.backendSourceClosureSha256,producerDescriptorSha256:verification.producerDescriptorSha256};
 const identity=builders.deriveCurrentProductionIdentityReceipt({originalReceipt:rawOriginal(frozen.sourceCommit,'api/identity-migration-receipt.json'),verification,association});
 const promotion={...rawOriginal(frozen.sourceCommit,'api/promotion-receipt.json'),generatedAt:verification.verifiedAt,generatedBy:'scripts/lib/current-stage-native-production.mjs',publicSafe:true,receiptState:'verified',reconciled:true,reconciliationScope:'existing-account-member-investor',currentAccountVerification:verification,productionPostflight:{schemaVersion:2,scope:CURRENT_PRODUCTION_SCOPE,...association,backendSourceVerified:true,fullRemoteAuthClosureObserved:true,beforeNativeBytesObserved:true,afterNativeImmutableAssociationRevalidated:true,afterNativeClosureBytesReobserved:false,fullInventoryBytesObserved:false,rawByteAuthority:'raw-immutable-pages-deployment-origin',customOriginRoutesHeadersShellVerified:true,workerAssociationVerified:true,applicationInventorySha256:deployment.applicationInventorySha256,authInputClosureSha256:deployment.authInputClosureSha256,pages:afterPages,worker:afterWorker,runtimeProvenance:pair.runtimeProvenance,journeySha256:verification.journeySha256,allAffectedJourneysPassed:true,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,metadataPublicationPending:true,fullReleaseAccepted:false}};
 const preflightProof={...baseProof,mode:'isolated-variant',generatedAt:preflight.releaseProofGeneratedAt,releaseState:'hold',rolloutAuthorization:authorization,staging:{...baseProof.staging,candidateBuildSha:frozen.sourceCommit,productionSource:context.receipt.productionSource,stageVariant:context.receipt.stageVariant,historicalObservation:context.historicalStagePreflight},actualRunPreflight:preflight,checks:preflight.checks,blockers:preflight.blockers};
 const proof=proofBuilders.deriveCurrentProductionPostflightProof({preflightProof,identityReceipt:identity,promotionReceipt:promotion,journeySha256:verification.journeySha256,authorization});
 need(Array.isArray(proof.productionPostflight?.remainingBlockers)&&proof.productionPostflight.remainingBlockers.length===0,'remaining-non-native-blockers');
 const outputs={'api/identity-migration-receipt.json':identity,'api/promotion-receipt.json':promotion,'api/release-proof.json':proof};const rawOutputs=Object.fromEntries(CURRENT_PRODUCTION_OUTPUTS.map(file=>[file,Buffer.from(JSON.stringify(outputs[file],null,2)+'\n')]));
 need(Object.values(rawOutputs).every(b=>b.length>0&&b.length<=32768)&&Object.values(rawOutputs).reduce((n,b)=>n+b.length,0)<=32768,'public-carrier-bound');
 for(const [file,raw]of Object.entries(rawOutputs)){need(outputs[file].publicSafe===true,'public-output-safe');const p=path.join(directory,file);fs.mkdirSync(path.dirname(p),{recursive:true,mode:0o700});fs.writeFileSync(p,raw,{flag:'wx',mode:0o600});}
 const result={schemaVersion:2,scope:CURRENT_PRODUCTION_SCOPE,environment:'production',sourceCommit:frozen.sourceCommit,sourceTreeSha:frozen.sourceTreeSha,runId:run.runId,runAttempt:run.runAttempt,installationPayloadSha256:request.installationPayloadSha256,startedAt,finishedAt:new Date().toISOString(),journeySha256:verification.journeySha256,identityReceiptSha256:postflightHash(rawOutputs['api/identity-migration-receipt.json']),releaseProofSha256:postflightHash(rawOutputs['api/release-proof.json']),promotionReceiptSha256:postflightHash(rawOutputs['api/promotion-receipt.json']),associationSha256:postflightHash(JSON.stringify(deployment)),applicationInventorySha256:deployment.applicationInventorySha256,overlayPathSetSha256:postflightHash(JSON.stringify(CURRENT_PRODUCTION_OUTPUTS)),backendSourceClosureSha256:verification.backendSourceClosureSha256,backendSourceVerified:true,allAffectedJourneysPassed:true,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,investorAccessKind:verification.investorAccessKind,investorPrivateUiVerified:true,approvedInvestorObserved:verification.approvedInvestorVerified,cleanupComplete:true,metadataPublicationPending:true,fullReleaseAccepted:false};
 validateCurrentProductionResult(result,request);
 assertProductionPostflightContext(context);verifySource(descriptor);need(Date.parse(result.finishedAt)<=request.deadlineEpochMs,'actual-request-window');
 fs.writeFileSync(path.join(directory,'CURRENT_JOURNEY.json'),JSON.stringify(journey,null,2)+'\n',{flag:'wx',mode:0o600});fs.writeFileSync(path.join(directory,'RESULT.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
 const cap=Object.freeze({kind:CURRENT_PRODUCTION_SCOPE});completed.set(cap,{result,digest:postflightHash(JSON.stringify(result))});return cap;
}
export function consumeCurrentProductionNativePostflight(cap){const value=completed.get(cap);need(value&&value.digest===postflightHash(JSON.stringify(value.result)),'actual-one-use-production-execution-required');completed.delete(cap);return value.result;}
