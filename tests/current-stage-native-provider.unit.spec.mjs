// Synthetic UNIT inputs only. Staging sign-in checks accept only the Obelisk
// staging service and production checks only production Obelisk (D-S430.2).
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {STAGE_PROVIDER,PRODUCTION_PROVIDER,fixedProvider} from '../scripts/lib/current-stage-native-provider.mjs';
import {TARGET,PRODUCTION_TARGET} from '../scripts/lib/current-stage-native-observer.mjs';
import {FIXED} from '../scripts/lib/current-stage-native-callback-boundaries.mjs';
import {assertAccountChoice} from '../scripts/lib/current-stage-native-controls.mjs';
import {providerReturnBinding,validateProviderSwitch,validateMagicLink,isOrdinaryTotpSubmit,continueOrdinaryTotp} from '../scripts/lib/current-stage-native-entry.mjs';

const signin=provider=>{const ret=provider+'/auth/authorize/complete?req=UNIT-request-123';return {ret,url:provider+'/auth?screen=signin&return='+encodeURIComponent(ret)};};

test('the two providers are fixed and nothing else is accepted',()=>{
 assert.equal(STAGE_PROVIDER,'https://staging.obeliskgate.com');
 assert.equal(PRODUCTION_PROVIDER,'https://obeliskgate.com');
 for(const p of [STAGE_PROVIDER,PRODUCTION_PROVIDER])assert.equal(fixedProvider(p),p);
 for(const bad of ['https://evil.invalid','https://obeliskgate.com/','http://staging.obeliskgate.com',undefined,null,''])assert.throws(()=>fixedProvider(bad),/fixed-provider/);
});

test('staging targets name the staging provider and production targets the production one',()=>{
 assert.equal(TARGET.issuer,STAGE_PROVIDER);
 assert.equal(FIXED.issuer,STAGE_PROVIDER);
 assert.equal(PRODUCTION_TARGET.issuer,PRODUCTION_PROVIDER);
});

test('a provider return binds only to the provider the caller named',()=>{
 const stage=signin(STAGE_PROVIDER),prod=signin(PRODUCTION_PROVIDER);
 assert.equal(providerReturnBinding(stage.url,STAGE_PROVIDER),stage.ret);
 assert.equal(providerReturnBinding(prod.url,PRODUCTION_PROVIDER),prod.ret);
 assert.equal(providerReturnBinding(prod.url),prod.ret);
 assert.throws(()=>providerReturnBinding(stage.url),/provider-origin/);
 assert.throws(()=>providerReturnBinding(prod.url,STAGE_PROVIDER),/provider-origin/);
 assert.throws(()=>providerReturnBinding(stage.url,PRODUCTION_PROVIDER),/provider-origin/);
 // A staging page whose return points at production is still refused.
 const mixed=STAGE_PROVIDER+'/auth?screen=signin&return='+encodeURIComponent(prod.ret);
 assert.throws(()=>providerReturnBinding(mixed,STAGE_PROVIDER),/provider-owned-return/);
});

test('account switch, email link and code submission stay on the named provider',()=>{
 const stage=signin(STAGE_PROVIDER);
 assert.equal(validateProviderSwitch(stage.url,'/auth?screen=signin&switch=1&return='+encodeURIComponent(stage.ret),null,STAGE_PROVIDER).binding,stage.ret);
 assert.throws(()=>validateProviderSwitch(stage.url,'/auth?screen=signin&switch=1&return='+encodeURIComponent(stage.ret)),/provider-origin/);
 const token='A'.repeat(43),link=p=>p+'/auth/magic?token='+token+'&return='+encodeURIComponent(stage.ret);
 assert.equal(validateMagicLink(link(STAGE_PROVIDER),stage.ret,'',STAGE_PROVIDER),link(STAGE_PROVIDER));
 assert.throws(()=>validateMagicLink(link(PRODUCTION_PROVIDER),stage.ret,'',STAGE_PROVIDER),/provider-magic-origin-path/);
 const response=(url,method='POST')=>({url:()=>url,request:()=>({method:()=>method})});
 assert.equal(isOrdinaryTotpSubmit(response(STAGE_PROVIDER+'/auth/totp/signin'),STAGE_PROVIDER),true);
 assert.equal(isOrdinaryTotpSubmit(response(PRODUCTION_PROVIDER+'/auth/totp/signin'),STAGE_PROVIDER),false);
 assert.equal(isOrdinaryTotpSubmit(response(STAGE_PROVIDER+'/auth/totp/signin')),false);
});

test('account choice is proved only on the named provider',()=>{
 const seen=origin=>({providerOrigin:origin,normalSigninIntent:true,explicitAccountChoiceVisible:true,editableProviderIdentifier:true,visibleTotpChoice:true});
 assert.equal(assertAccountChoice(seen(STAGE_PROVIDER),'headless-totp',STAGE_PROVIDER).accountChoiceObserved,true);
 assert.throws(()=>assertAccountChoice(seen(PRODUCTION_PROVIDER),'headless-totp',STAGE_PROVIDER),/provider-signin-contract/);
 assert.throws(()=>assertAccountChoice(seen(STAGE_PROVIDER),'headless-totp'),/provider-signin-contract/);
});

test('only the staging Worker sets the staging issuer',()=>{
 const toml=fs.readFileSync(new URL('../cloudflare/wrangler.toml',import.meta.url),'utf8');
 const section=name=>{const start=toml.indexOf('\n['+name+']\n');assert.ok(start>=0,name);const rest=toml.slice(start+name.length+4);const end=rest.search(/\n\[/);return end<0?rest:rest.slice(0,end);};
 assert.match(section('env.staging.vars'),/^OBELISK_ISSUER = "https:\/\/staging\.obeliskgate\.com"$/m);
 assert.doesNotMatch(section('env.production.vars'),/OBELISK_ISSUER/);
 assert.equal(toml.match(/^OBELISK_ISSUER\s*=/gm).length,1);
});

test('code entry refuses a site and provider that do not belong together',async()=>{
 const page={url:()=>{throw Error('page-must-not-be-read');}};
 for(const [provider,rp] of [[STAGE_PROVIDER,'https://vaultsparkstudios.com'],[PRODUCTION_PROVIDER,'https://website.staging.vaultsparkstudios.com'],[STAGE_PROVIDER,undefined],[undefined,'https://website.staging.vaultsparkstudios.com']])
  await assert.rejects(()=>continueOrdinaryTotp(page,provider,rp),/fixed-provider|provider-rp-pair/);
});
