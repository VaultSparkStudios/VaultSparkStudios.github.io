// Local presentation data only. No tokens, real identity or authorization proof.
import test from 'node:test';import assert from 'node:assert/strict';
import {launchBrowser,openFixture,html} from './fixtures/browser-harness.mjs';
for(const state of ['free','sparked','eternal','expired','canceled','subscription-error','member-error','throws','pending'])test(`account menu preserves identity with ${state} membership data`,async()=>{
 const expected=state==='sparked'?'SPARKED':state==='eternal'?'ETERNAL':['free','expired','canceled'].includes(state)?'MEMBER':'ACCOUNT';
 const browser=await launchBrowser();const f=await openFixture(browser,{pages:{'/':html({body:'<header class="site-header"><div class="nav-right"><a class="nav-signin" href="/login">Sign in</a><a data-vs-join href="/invite/">Create account</a></div></header><script src="/assets/signed-in-state.js" defer></script><script src="/assets/account-chip-loader.js" defer></script>'})},initScripts:[{arg:state,fn:state=>{
  window.VSSupabase={auth:{getSession:async()=>({data:{session:{user:{id:'fixture-member',email:'member@example.test',user_metadata:{display_name:'Identity Name'}}}}})},from:table=>({select(){return this;},eq(){return this;},async maybeSingle(){
    if(state==='pending')return new Promise(()=>{});
    if(state==='throws'&&table==='subscriptions')throw Error('Local transport unavailable');
    const error=table===(state==='member-error'?'vault_members':'subscriptions')&&state.endsWith('-error')?{message:'Local lookup unavailable'}:null;
    const data=table==='vault_members'?{username:'Studio Handle',plan_key:state==='free'?'free':'vault_sparked_pro',is_sparked:state!=='free'}:state==='free'||state==='subscription-error'||state==='throws'?null:{plan:state==='sparked'?'vault_sparked':'vault_sparked_pro',status:state==='canceled'?'canceled':'active',current_period_end:state==='expired'?'2000-01-01':'2099-01-01'};
    return {data,error};
  }})};
 }}]});
 try{await f.goto('/');await f.page.locator('.vs-account-chip').waitFor({timeout:2500});await f.page.waitForFunction(expected=>document.querySelector('.vs-account-chip__tier')?.textContent===expected,expected);
  assert.equal(await f.page.locator('.vs-account-chip').count(),1);
  assert.equal(await f.page.locator('.nav-signin').isVisible(),false);assert.equal(await f.page.locator('[data-vs-join]').isVisible(),false);
  if(state==='pending')assert.match(await f.page.locator('.vs-account-chip').getAttribute('aria-label'),/Identity Name/);
  await f.page.locator('.vs-account-chip').click();assert.equal(await f.page.getByRole('menuitem',{name:'Sign out',exact:true}).isVisible(),true);
  if(state==='eternal'){
    const menu=f.page.locator('.vs-account-menu');
    const plans=menu.getByRole('menuitem',{name:'Membership plans',exact:true});
    assert.equal(await plans.isVisible(),true,'Eternal members retain neutral plan information');
    assert.equal(await plans.getAttribute('href'),'/membership/#checkout-availability');
    assert.equal(await menu.getByRole('menuitem',{name:/upgrade/i}).count(),0,'Eternal members receive no Upgrade CTA');
  }
  assert.deepEqual(f.log.errors,[]);
 }finally{await f.close();await browser.close();}
});
