// Current real-account producer. Import is inert. No caller outcome/Page/auth or
// readback injection; only the fixed installer module can issue the input capability.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
import {execFileSync} from './safe-spawn.mjs';
import {compareShellHtml} from './shell-parity.mjs';
import {readOwned,verifyFrozenSource,validateInstallation,canonical,assertProductionPostflightContext} from './isolated-staging-evidence.mjs';
import {launchCurrentBrowser} from './current-stage-native-launcher.mjs';
import {ceremonyMode,launchManualSigninBrowser,waitForManualPasskey,waitForManualTotp} from './current-stage-native-manual.mjs';
import {TARGET,PRODUCTION_TARGET,plan,attachSelectedObserver,attachProductionObserver,createPairCapability,assertPairComplete,discardPairCapability} from './current-stage-native-observer.mjs';
import {checkControlsAndProbe,observeAccountChoice,dropdownLogout,checkProductionControlsAndProbe,observeProductionAccountChoice,productionDropdownLogout} from './current-stage-native-controls.mjs';
import {probeCallbackContext} from './current-stage-native-callback-boundaries.mjs';
import {CURRENT_NATIVE_SCOPE} from './current-stage-native-contract.mjs';
import {continueOrdinaryProviderSignin,continueOrdinaryProductionSignin} from './current-stage-native-entry.mjs';
export {CURRENT_NATIVE_SCOPE};
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const need=(v,c)=>{if(!v)throw Error('current-stage-native:'+c);};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const isHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export const BRACKET_KEYS=Object.freeze(['sourceCommit','workerVersionId','workerResourcesSha256','stageManifestSha256','fullInventorySha256','backendSourceClosureSha256','migrationReceiptSha256','stableBracketSha256']);
export const REQUIRED_SOURCE_FILES=Object.freeze(['observer','controls','browser-runtime','launcher','manual','factory','callback-boundaries','contract','entry'].map(n=>'scripts/lib/current-stage-native-'+n+'.mjs').concat(['scripts/lib/current-stage-install-runtime.mjs']));
function keys(v,expected,code){need(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...expected].sort().join('|'),code);}
export function assertBracket(actual,expected){
 keys(actual,BRACKET_KEYS,'bracket-fields');keys(expected,BRACKET_KEYS,'expected-bracket-fields');
 need(/^[a-f0-9]{40}$/.test(expected.sourceCommit)&&expected.workerVersionId===TARGET.workerVersion,'bracket-fixed-source-worker');
 for(const k of BRACKET_KEYS.slice(2))need(isHash(expected[k]),'bracket-hash');
 need(BRACKET_KEYS.every(k=>actual[k]===expected[k]),'current-installation-drift');return actual;
}
function verifySources(runtime){
 need(Array.isArray(runtime.sourceRows)&&runtime.sourceRows.length>0&&runtime.sourceRows.length<=512,'source-closure-bound');const seen=new Set();
 for(const row of runtime.sourceRows){keys(row,['file','sha256'],'source-row');need(typeof row.file==='string'&&isHash(row.sha256)&&!seen.has(row.file),'source-row-hash-unique');seen.add(row.file);
  const prefix='../vaultspark-studio-ops/scripts/';const bytes=row.file.startsWith(prefix)?readOwned(path.resolve(ROOT,'../vaultspark-studio-ops'),'scripts/'+row.file.slice(prefix.length)):readOwned(ROOT,row.file);
  need(sha(bytes)===row.sha256,'source-closure-drift');
 }
 for(const file of REQUIRED_SOURCE_FILES)need(seen.has(file),'required-producer-source');
}
export function validateCurrentRuntimeShape(runtime){
 need(runtime&&isHash(runtime.descriptorSha256),'admitted-descriptor-required');
 need(runtime.installation?.schemaVersion===1&&runtime.installation.receipt?.schemaVersion==='1.1','real-schema11-installation-required');
 for(const k of ['sourceCommit','sourceTreeSha','verifierContractSha256'])need(runtime.installation[k]===runtime.frozen?.[k],'installation-source');
 const r=runtime.installation.receipt;
 need(r.installationEvidence?.workerVersionId===TARGET.workerVersion&&r.stageVariant?.rawManifestSha256===runtime.expectedBracket?.stageManifestSha256&&r.stageVariant?.fullInventorySha256===runtime.expectedBracket?.fullInventorySha256,'installation-resource-association');
 need(Number.isSafeInteger(runtime.preservationRelationCount)&&runtime.preservationRelationCount>0&&runtime.preservationRelationCount<=512&&isHash(runtime.preservationManifestSha256),'actual-current-database-manifest');
 need(runtime.frozen.sourceCommit===runtime.expectedBracket.sourceCommit,'bracket-source');assertBracket(runtime.expectedBracket,runtime.expectedBracket);return runtime;
}
const executions=new WeakMap();
export function assertNativeExecutionEnvironment(){
 need(process.execArgv.length===0,'node-exec-override');
 for(const k of ['NODE_OPTIONS','NODE_PATH','DEBUG','PWDEBUG','SELENIUM_REMOTE_URL','PW_TEST_CONNECT_WS_ENDPOINT','PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH','VAULTSPARK_FAST_NODE','VAULTSPARK_SECRETS_DIR_OVERRIDE','STUDIO_OPS_SECRETS_DIR'])need(!process.env[k],'runtime-override');
}
function writeCase(directory,report){
 const file=path.join(directory,report.audience+'-RECEIPT.json');const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n');need(bytes.length<=131072,'safe-receipt-bound');fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});return sha(bytes);
}
function safeFailure(error){
 const message=typeof error?.message==='string'?error.message:'';
 if(/^current-stage-native:[a-z0-9-]+$/.test(message))return message;
 const controls=message.match(/^current-controls:([a-z0-9-]+)$/);
 if(controls)return 'current-stage-native:controls-'+controls[1];
 const browser=message.match(/^page\.evaluate: Error: (account-observation-timeout|sdk-probe-timeout|eternal-probe-timeout|actual-sdk-session-required|probe-response-bound|probe-json|eternal-probe-json)(?:\r?\n|$)/);
 if(browser)return 'current-stage-native:'+browser[1];
 return error?.name==='TimeoutError'?'current-stage-native:ordinary-browser-timeout':'current-stage-native:ordinary-journey-incomplete';
}
function ownedRunDirectory(sourceCommit){
 let current=ROOT;
 for(const segment of ['.cache','current-stage-native',sourceCommit]){current=path.join(current,segment);if(!fs.existsSync(current))fs.mkdirSync(current,{mode:0o700});const s=fs.lstatSync(current);need(s.isDirectory()&&!s.isSymbolicLink()&&!(s.fileAttributes&1024),'owned-output-directory');}
 const directory=path.join(current,crypto.randomBytes(16).toString('hex'));fs.mkdirSync(directory,{mode:0o700});return directory;
}
// Chrome can omit HSTS from a cached document on the return visit. Inspect
// the actual navigation on both visits, then restore normal browser caching.
// No request interception, additional fetch, or copy of the session is needed.
export async function readFreshAdminDocument(page){
 const url=PRODUCTION_TARGET.stage+'/investor-portal/admin/';
 const session=await page.context().newCDPSession(page);
 try{
  await session.send('Network.enable');
  try{
   await session.send('Network.setCacheDisabled',{cacheDisabled:true});
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
   need(response&&response.url()===url&&page.url()===url&&!response.fromServiceWorker(),'authenticated-admin-document');
   need(!await response.finished(),'authenticated-admin-incomplete');
   const transferred=await page.evaluate(()=>performance.getEntriesByType('navigation')[0]?.transferSize);
   need(Number.isSafeInteger(transferred)&&transferred>0,'authenticated-admin-network');
   return response;
  }finally{
   await session.send('Network.setCacheDisabled',{cacheDisabled:false});
  }
 }finally{
  await session.detach();
 }
}
export async function assertAuthenticatedAdminResponse(response,pageUrl,sourceCommit){
 need(response&&response.status()===200&&/^[a-f0-9]{40}$/.test(sourceCommit),'authenticated-admin-http');
 for(const value of [response.url(),pageUrl]){const u=new URL(value);need(u.origin===PRODUCTION_TARGET.stage&&u.pathname==='/investor-portal/admin/','authenticated-admin-route');}
 const h=await response.allHeaders(),csp=h['content-security-policy']||'';
 need(csp.includes("default-src 'self'")&&csp.includes('script-src')&&!/(?:^|;)\s*(?:script-src|default-src)[^;]*\s\*(?:\s|;|$)/.test(csp),'authenticated-admin-headers-csp');
 need(h['x-content-type-options']==='nosniff','authenticated-admin-headers-nosniff');
 need(/^max-age=31536000/.test(h['strict-transport-security']||''),'authenticated-admin-headers-hsts');
 need(h['referrer-policy']==='strict-origin-when-cross-origin','authenticated-admin-headers-referrer');
 const raw=await response.body();need(raw.length>0&&raw.length<=4194304,'authenticated-admin-html-bound');
 const expected=execFileSync('git',['cat-file','blob',sourceCommit+':investor-portal/admin/index.html'],{cwd:ROOT,maxBuffer:4194304});
 need(compareShellHtml(expected.toString('utf8'),raw.toString('utf8')).ok,'authenticated-admin-shell-parity');
 return {route:'/investor-portal/admin/',authenticatedCustomOriginParityVerified:true,rawHtmlEqualityClaimed:false};
}
async function observePositiveSurface(runtime,observer,page,audience,production,report){
 if(audience==='member'){await page.locator('#dashboard-view').waitFor({state:'visible',timeout:20000});return observer.assertUi(20000);}
 await page.locator('#investor-main').waitFor({state:'visible',timeout:20000});await observer.drain();
 if(production&&observer.accessKind()==='admin'){
  await page.locator('#updatesList .inv-update-row,#updatesList .inv-empty').first().waitFor({state:'visible',timeout:20000});
  await observer.drain();
  const response=await readFreshAdminDocument(page);
  report.authenticatedAdminRoute=await assertAuthenticatedAdminResponse(response,page.url(),runtime.frozen.sourceCommit);
  await observer.verifyAdminUi();
  await returnFromAdmin(page,observer,PRODUCTION_TARGET.stage);
  await page.locator('#updatesList .inv-update-row,#updatesList .inv-empty').first().waitFor({state:'visible',timeout:20000});
 }else await page.locator('#updatesList .inv-update-expand-btn').first().waitFor({state:'visible',timeout:20000});
 return {...await observer.assertUi(),...await observer.readPositiveUpdate()};
}
async function clickOrdinarySignin(page,audience,site){
 need(audience==='member'||audience==='investor','ordinary-signin-audience');
 const entry=page.locator(audience==='member'?'#obelisk-sign-in':'#investorObeliskSignIn');
 await entry.waitFor({state:'visible',timeout:20000});
 const entryUrl=new URL(await entry.getAttribute('href'),site.stage);
 need(entryUrl.origin===site.stage&&entryUrl.pathname==='/login'&&entryUrl.searchParams.get('intent')==='signin'&&(entryUrl.searchParams.get('return')||'').startsWith(audience==='member'?'/vault-member/':'/investor-portal/'),'ordinary-signin-entry');
 await entry.click();
}
// The admin page reads the investor list twice: for the roster, then for the
// activity filter. The roster check can pass on the first answer, and leaving
// while the second is still arriving loses its body and holds the run. A page
// that never goes quiet still continues; the observer keeps its own verdict.
export async function returnFromAdmin(page,observer,origin){
 const current=new URL(page.url());
 need(current.origin===origin&&current.pathname==='/investor-portal/admin/','admin-return-origin');
 await page.waitForLoadState('networkidle',{timeout:15000}).catch(error=>{if(error?.name!=='TimeoutError')throw error;});
 await observer.drain();
 await page.goto(origin+'/investor-portal/updates/',{waitUntil:'domcontentloaded',timeout:30000});
}
// The dashboard starts its own authenticated reads after the SDK is ready.
// Navigating during those reads can evict their bodies from Chrome.
export async function openInvestorUpdates(page,observer,origin){
 const current=new URL(page.url());
 need(current.origin===origin,'investor-return-origin');
 if(current.pathname==='/investor-portal/updates/')return;
 if(current.pathname==='/investor-portal/'){
  await page.locator('#latestUpdateArea .inv-update-row, #latestUpdateArea .inv-empty').first().waitFor({state:'attached',timeout:20000});
  await observer.drain();
 }
 await page.goto(origin+'/investor-portal/updates/',{waitUntil:'domcontentloaded',timeout:30000});
}
async function runCase(runtime,installer,audience,pair,directory,channel,phase='stage',actorReadiness){
 const mode=ceremonyMode(actorReadiness);const production=phase==='production';need(production||phase==='stage','fixed-phase');const site=production?PRODUCTION_TARGET:TARGET;
 const check=production?page=>checkProductionControlsAndProbe(page,runtime.context.request.deadlineEpochMs):checkControlsAndProbe;
 const attach=production?attachProductionObserver:attachSelectedObserver,choose=production?observeProductionAccountChoice:observeAccountChoice,signout=production?productionDropdownLogout:dropdownLogout,enter=production?continueOrdinaryProductionSignin:continueOrdinaryProviderSignin;
 const startedAt=new Date().toISOString(),report={schemaVersion:1,scope:production?'s419-current-production-postflight-v1':CURRENT_NATIVE_SCOPE,...runtime.frozen,audience,intent:'signin',startedAt,ceremonyMode:mode,completed:false,rawAuthMaterialPersisted:false};
 let live,observer,logout,positive,controls,choice,boundaries,finished=false,stageActorId=null;
 const bracket=async()=>{verifySources(runtime);const value=production?await installer.assertCurrentProductionInstallation(runtime):await installer.assertCurrentStageInstallation(runtime);(production?assertProductionBracket:assertBracket)(value,runtime.expectedBracket);return value;};
 try{
  await bracket();if(!production){boundaries=await probeCallbackContext({execute:true,includeAnonymous:true});
  need(boundaries.passed===true&&boundaries.authenticatedAcceptance===false&&boundaries.ownedCallbackCleanupVerified===6&&boundaries.providerRedirectsFollowed===0,'callback-boundary-probe');}
  live=mode==='headless-totp'?await launchCurrentBrowser(ROOT,runtime.browserRuntime,channel):await launchManualSigninBrowser(ROOT,runtime.browserRuntime,channel,actorReadiness);const page=await live.context.newPage();page.setDefaultTimeout(20000);
  const consent=page.locator('.vs-cookie-banner #cookieDecline');
  await page.addLocatorHandler(consent,async decline=>{
   const current=new URL(page.url());
   const ownPortal=audience==='member'?current.pathname==='/vault-member/':current.pathname.startsWith('/investor-portal/');
   need(current.origin===site.stage&&ownPortal,'analytics-notice-portal-origin');
   await decline.click({timeout:5000});
  },{times:1});
  if(audience==='member'){
   const releaseNotice=page.locator('#whats-new-modal #whats-new-close-btn');
   await page.addLocatorHandler(releaseNotice,async close=>{
    const current=new URL(page.url());
    need(current.origin===site.stage&&current.pathname==='/vault-member/','release-notice-member-origin');
    await close.click({timeout:5000});
   },{times:2});
  }
  observer=attach(page,plan(audience,'signin'),pair);
  const completeSignin = async phase => {
   if (mode === 'headed-manual-passkey') await waitForManualPasskey(page,observer,audience,phase,site.issuer);
   else if (mode === 'headed-manual-totp') await waitForManualTotp(page,observer,audience,phase,site.issuer);
   else { await enter(page); await observer.waitIdentity(120000); }
   await observer.validateNativeLifecycle();
  };
  const profileUrl=site.stage+(audience==='investor'?'/investor-portal/updates/':plan(audience,'signin').profile);
  const observeProfile=async()=>{
   if(audience==='investor')await openInvestorUpdates(page,observer,site.stage);
   else if(page.url()!==profileUrl)await page.goto(profileUrl,{waitUntil:'domcontentloaded',timeout:30000});
   return observePositiveSurface(runtime,observer,page,audience,production,report);
  };
  await page.goto(site.stage+plan(audience,'signin').entry,{waitUntil:'domcontentloaded',timeout:30000});
  await clickOrdinarySignin(page,audience,site);
  await observer.drain();need(observer.project().holdReasons.length===0,'provider-authorization-held');
  // A real provider-owned sign-in must complete this normal PKCE/callback flow.
  // Both modes use a fresh context with no imported session or credentials.
  await completeSignin('initial');
  positive=await observeProfile();
  controls=await check(page);
  choice=await choose(page,observer,mode);
  // Chooser visibility is insufficient: complete ordinary reauthentication as
  // the SAME original actor, verify its SDK bridge/private UI again, then logout.
  await completeSignin('account-choice');
  positive=await observeProfile();
  controls=await check(page);logout=await signout(page,observer,live.context);
  await observer.finalize();live.verifyRuntime();await bracket();finished=true;
  if(!production&&audience==='member')stageActorId=observer.stageFixtureUserId();
 }catch(error){
  report.failure=safeFailure(error);
  if(error.probeDiagnostics)report.probeDiagnostics=error.probeDiagnostics;
 }
 finally{
  if(observer&&live&&!logout){try{
   await observer.drain();const p=observer.project();const page=live.context.pages()[0];
   if(p.edgeCompatibilityIdentityMatched){
    if(!p.holdReasons.length&&page&&new URL(page.url()).origin===site.stage)logout=await signout(page,observer,live.context);
    if(!logout)report.failureCleanupUncertain=true;
   }
  }catch{report.failureCleanupUncertain=true;}}
  if(observer){try{await observer.drain();report.observations=observer.project();if(report.observations.holdReasons.length)finished=false;}catch{finished=false;}observer.dispose();}
  let closed=false;if(live){try{await live.context.close();await live.browser.close();live.verifyRuntime();closed=true;}catch{finished=false;try{await live.browser.close();}catch{}}}
  report.browserCleanupVerified=closed;report.cleanupComplete=closed&&!!logout;report.completed=finished&&report.cleanupComplete&&!report.failureCleanupUncertain;
  report.finishedAt=new Date().toISOString();report.positiveUi=positive||null;report.controlsVerified=!!controls;report.authenticatedProbeVerified=!!controls?.probe?.authenticatedBackendObserved;report.backendRecognition=controls?.probe||null;report.accountChoiceVerified=!!choice?.accountChoiceObserved;report.accountChoiceKind=choice?.kind||null;report.newDropdownLogoutVerified=!!logout?.newDropdownSignoutUsed;report.logoutChecks=logout||null;report.callbackBoundariesVerified=production?finished&&report.observations?.samePageCallbackObserved===true:boundaries?.passed===true;
  if(!production&&audience==='member')report.privateActorMetadataScope='UUID-only separate stage handoff after completed member receipt';
 }
 const receiptSha256=writeCase(directory,report);need(report.completed,'actual-case-incomplete');
 if(!production&&audience==='member'){
  try{
   need(typeof stageActorId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(stageActorId),'actual-stage-actor-uuid');
   const memberReceipt={file:path.relative(ROOT,path.join(directory,'member-RECEIPT.json')).split(path.sep).join('/'),sha256:receiptSha256};
   const handoff={scope:'s419-existing-stage-actor-fixture-handoff-v1',...runtime.frozen,userId:stageActorId,memberReceipt,actorInput:'genuine-member-callback-sdk',notAuthenticationProof:true};
   const file=path.join(directory,'ACTOR_FIXTURE_HANDOFF.json'),raw=Buffer.from(JSON.stringify(handoff,null,2)+'\n');fs.writeFileSync(file,raw,{flag:'wx',mode:0o600});
   process.stdout.write(JSON.stringify({scope:'s419-stage-actor-fixture-ready-v1',directory:path.relative(ROOT,directory).split(path.sep).join('/'),memberReceipt,handoff:{file:path.relative(ROOT,file).split(path.sep).join('/'),sha256:sha(raw)},notAuthenticationProof:true})+'\n');
  }finally{stageActorId=null;}
 }
 const safe={audience,positiveUi:report.positiveUi,controlsVerified:report.controlsVerified,authenticatedProbeVerified:report.authenticatedProbeVerified,accountChoiceVerified:report.accountChoiceVerified,newDropdownLogoutVerified:report.newDropdownLogoutVerified,cleanupComplete:report.cleanupComplete};
 return {audience,intent:'signin',startedAt:report.startedAt,finishedAt:report.finishedAt,receiptSha256,safeOutcomeSha256:sha(canonical(safe)),positiveUiPassed:true,ordinaryLogoutVerified:true,callbackBoundariesVerified:true,controlsVerified:true,authenticatedProbeVerified:true,accountChoiceVerified:true,newDropdownLogoutVerified:true,...(production&&audience==='investor'?{investorAccessKind:positive.investorAccessKind,investorPrivateUiVerified:positive.investorPrivateUiPassed===true,approvedInvestorVerified:positive.approvedInvestorUiPassed===true,authenticatedAdminRouteVerified:report.authenticatedAdminRoute?.authenticatedCustomOriginParityVerified===true,publishedBodyVerified:positive.publishedBodyVerified===true||positive.exactReturnedPublishedBodyMatched===true,publishedEmptyStateVerified:positive.publishedEmptyStateVerified===true}: {})};
}
export async function executeCurrentStageNativePair(input){
 keys(input,['installationCapability','channel',...(Object.hasOwn(input||{},'actorReadiness')?['actorReadiness']:[])],'factory-input-fields');const mode=ceremonyMode(input.actorReadiness);need(['chrome','msedge'].includes(input.channel),'explicit-pinned-channel');assertNativeExecutionEnvironment();
 // Fixed import, never a caller-supplied producer, Page or readback function.
 const installer=await import('./current-stage-install-runtime.mjs');const runtime=validateCurrentRuntimeShape(installer.consumeCurrentStageInstallation(input.installationCapability));
 verifySources(runtime);const frozen=verifyFrozenSource(ROOT,runtime.frozen.sourceCommit,{candidateArtifact:'compiled-build'});need(canonical(frozen)===canonical(runtime.frozen),'current-frozen-source');
 validateInstallation(runtime.installation,frozen,String(readOwned(ROOT,'data/staging-deploy-history.ndjson')));
 assertBracket(await installer.assertCurrentStageInstallation(runtime),runtime.expectedBracket);
 const directory=ownedRunDirectory(frozen.sourceCommit);
 const pair=createPairCapability(),cases=[],startedAt=new Date().toISOString();
 try{for(const audience of ['member','investor'])cases.push(await runCase(runtime,installer,audience,pair,directory,input.channel,'stage',input.actorReadiness));assertPairComplete(pair);}finally{discardPairCapability(pair);}
 verifySources(runtime);assertBracket(await installer.assertCurrentStageInstallation(runtime),runtime.expectedBracket);
 const r=runtime.installation.receipt;
 const stageNative={schemaVersion:1,scope:CURRENT_NATIVE_SCOPE,ceremonyMode:mode,repository:'VaultSparkStudios/VaultSparkStudios.github.io',environment:'staging',session:419,...frozen,stageSealSha256:r.stageVariant.sealSha256,installReceiptSha256:r.installationEvidence.installReceiptSha256,postReceiptSha256:r.installationEvidence.postReceiptSha256,stageManifestSha256:r.stageVariant.rawManifestSha256,workerVersion:TARGET.workerVersion,workerResourcesSha256:runtime.expectedBracket.workerResourcesSha256,sourceSnapshotSha256:r.lineage.sourceSnapshotSha256,stageInputInventorySha256:r.stageVariant.fullInventorySha256,executionDescriptorSha256:runtime.descriptorSha256,startedAt,finishedAt:new Date().toISOString(),sameSubjectVerified:true,cleanupComplete:true,preservationRelationCount:runtime.preservationRelationCount,preservationManifestSha256:runtime.preservationManifestSha256,cases,productionNativePending:true,productionIdentityVerified:false,fullReleaseAccepted:false,newWebsiteProfileClaimed:false,sharedIdentitySignupClaimed:false,signatureCryptographicallyVerifiedByHarness:false,nativeIssuanceServerRequestsObserved:false};
 const cap=Object.freeze({kind:CURRENT_NATIVE_SCOPE});executions.set(cap,{stageNative,digest:sha(canonical(stageNative))});return cap;
}
export function consumeCurrentStageNativePair(cap){
 const result=executions.get(cap);need(result&&result.digest===sha(canonical(result.stageNative)),'actual-single-use-execution-required');executions.delete(cap);return result.stageNative;
}

export const PRODUCTION_BRACKET_KEYS=Object.freeze(['sourceCommit','workerVersionId','workerResourcesSha256','applicationInventorySha256','backendSourceClosureSha256','migrationReceiptSha256','stableBracketSha256']);
export function assertProductionBracket(actual,expected){keys(actual,PRODUCTION_BRACKET_KEYS,'production-bracket-fields');keys(expected,PRODUCTION_BRACKET_KEYS,'production-expected-bracket-fields');need(/^[a-f0-9]{40}$/.test(expected.sourceCommit)&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(expected.workerVersionId),'production-target-shape');for(const k of PRODUCTION_BRACKET_KEYS.slice(2))need(isHash(expected[k]),'production-bracket-hashes');need(PRODUCTION_BRACKET_KEYS.every(k=>actual[k]===expected[k]),'production-installation-drift');return actual;}
const productionExecutions=new WeakMap();
export async function executeCurrentProductionPair(input){
 keys(input,['context','channel',...(Object.hasOwn(input||{},'actorReadiness')?['actorReadiness']:[])],'production-pair-input');const mode=ceremonyMode(input.actorReadiness);need(['chrome','msedge'].includes(input.channel),'explicit-pinned-channel');assertNativeExecutionEnvironment();assertProductionPostflightContext(input.context);
 const installer=await import('./current-stage-install-runtime.mjs'),runtime=await installer.consumeCurrentProductionInstallation(input.context);need(runtime.context===input.context&&isHash(runtime.descriptorSha256),'production-runtime-context');verifySources(runtime);
 const frozen=verifyFrozenSource(ROOT,runtime.frozen.sourceCommit,{candidateArtifact:'compiled-build'});need(canonical(frozen)===canonical(runtime.frozen),'production-frozen-source');assertProductionBracket(await installer.assertCurrentProductionInstallation(runtime),runtime.expectedBracket);
 const directory=ownedRunDirectory(frozen.sourceCommit),startedAt=new Date().toISOString(),pair=createPairCapability(),cases=[];
 try{for(const audience of ['member','investor'])cases.push(await runCase(runtime,installer,audience,pair,directory,input.channel,'production',input.actorReadiness));assertPairComplete(pair);}finally{discardPairCapability(pair);}
 verifySources(runtime);assertProductionPostflightContext(input.context);assertProductionBracket(await installer.assertCurrentProductionInstallation(runtime),runtime.expectedBracket);
 const runtimeProvenance={nodeBinarySha256:runtime.browserRuntime.node.sha256,browserExecutableSha256:runtime.browserRuntime.browserChannels[input.channel].sha256,playwrightInventorySha256:sha(canonical(runtime.browserRuntime.playwrightRuntime)),runtimeHelperSha256:runtime.sourceRows.find(r=>r.file==='scripts/lib/current-stage-native-browser-runtime.mjs').sha256};
 const result={scope:'s419-current-production-postflight-v1',environment:'production',ceremonyMode:mode,...frozen,startedAt,finishedAt:new Date().toISOString(),workerVersionId:runtime.expectedBracket.workerVersionId,applicationInventorySha256:runtime.expectedBracket.applicationInventorySha256,backendSourceClosureSha256:runtime.expectedBracket.backendSourceClosureSha256,producerDescriptorSha256:runtime.descriptorSha256,runtimeProvenance,sameSubjectVerified:true,cleanupComplete:true,allAffectedJourneysPassed:true,sharedIdentitySignupClaimed:false,newWebsiteProfileClaimed:false,cases,directory};
 const cap=Object.freeze({kind:result.scope});productionExecutions.set(cap,{result,digest:sha(canonical(result)),runtime,installer});return cap;
}
export function consumeCurrentProductionPair(cap){const r=productionExecutions.get(cap);need(r&&r.digest===sha(canonical(r.result)),'actual-production-single-use-execution-required');productionExecutions.delete(cap);return r.result;}
export async function revalidateCurrentProductionPair(cap){
 const r=productionExecutions.get(cap);need(r&&r.digest===sha(canonical(r.result)),'actual-production-single-use-execution-required');verifySources(r.runtime);assertProductionPostflightContext(r.runtime.context);assertProductionBracket(await r.installer.assertCurrentProductionInstallation(r.runtime),r.runtime.expectedBracket);return true;
}
