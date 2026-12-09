// Synthetic unit inputs only; never real authentication or deployment evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {currentVerificationFromPair,executeCurrentProductionNativePostflight} from '../scripts/lib/current-stage-native-production.mjs';
import {invokeNativeInstallProjectionCurrent} from '../scripts/lib/isolated-staging-evidence.mjs';
import {CURRENT_PRODUCTION_SCOPE} from '../scripts/lib/current-stage-native-contract.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function fixture(){
 const descriptor={unitOnly:'not-a-production-descriptor'};
 const sourceCommit='a'.repeat(40),sourceTreeSha='b'.repeat(40),workerVersionId='00000000-0000-4000-8000-000000000001',applicationInventorySha256='c'.repeat(64);
 const c=audience=>({audience,intent:'signin',positiveUiPassed:true,ordinaryLogoutVerified:true,callbackBoundariesVerified:true,controlsVerified:true,authenticatedProbeVerified:true,accountChoiceVerified:true,newDropdownLogoutVerified:true});
 const pair={scope:CURRENT_PRODUCTION_SCOPE,environment:'production',sourceCommit,sourceTreeSha,allAffectedJourneysPassed:true,sameSubjectVerified:true,cleanupComplete:true,workerVersionId,applicationInventorySha256,backendSourceClosureSha256:'d'.repeat(64),producerDescriptorSha256:hash(descriptor),sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,finishedAt:'2026-12-09T00:00:00Z',cases:[c('member'),{...c('investor'),investorAccessKind:'approved-investor',investorPrivateUiVerified:true,approvedInvestorVerified:true}]};
 const request={sourceCommit,sourceTreeSha,workflowRunId:1,workflowRunAttempt:1,installationPayloadSha256:'e'.repeat(64),productionDeployment:{workerVersionId,applicationInventorySha256}};
 return{pair,request,descriptor};
}
test('published journey labels the actual owned ceremony, never a request-supplied mode',()=>{
 const {pair,request,descriptor}=fixture();pair.ceremonyMode='headed-manual-passkey';request.ceremonyMode='headless-totp';
 const out=currentVerificationFromPair(pair,request,descriptor);
 assert.equal(out.journey.ceremonyMode,'headed-manual-passkey');
 assert.equal(out.verification.journeySha256,hash(out.journey));
 assert.equal(out.verification.sharedIdentitySignupClaimed,false);
});
test('legacy absent ceremony remains absent; unknown modes and incomplete real-case shapes refuse',()=>{
 const {pair,request,descriptor}=fixture();assert.equal(Object.hasOwn(currentVerificationFromPair(pair,request,descriptor).journey,'ceremonyMode'),false);
 pair.ceremonyMode='arbitrary-browser';assert.throws(()=>currentVerificationFromPair(pair,request,descriptor),/actual-production-ceremony-mode/);
 pair.ceremonyMode='headed-manual-passkey';pair.cases[0].controlsVerified=false;assert.throws(()=>currentVerificationFromPair(pair,request,descriptor),/actual-controlsVerified/);
});
test('production readiness cannot introduce arbitrary mode or personal browser options before context admission',async()=>{
 await assert.rejects(()=>executeCurrentProductionNativePostflight({context:null,channel:'chrome',actorReadiness:'arbitrary-browser'}),/fixed-production-readiness/);
 await assert.rejects(()=>executeCurrentProductionNativePostflight({context:null,channel:'chrome',actorReadiness:'existing-authorized-manual-passkey',profile:'personal'}),/fixed-production-input/);
});
test('stage broker refuses arbitrary readiness before source/runtime/browser work',async()=>{
 await assert.rejects(()=>invokeNativeInstallProjectionCurrent(null,null,null,null,'chrome','arbitrary-browser'),/current-native-readiness/);
});
