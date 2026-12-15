import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ORIGIN,launchBrowser,openFixture,waitFor} from './fixtures/browser-harness.mjs';
let browser;before(async()=>{browser=await launchBrowser();});after(async()=>{await browser?.close();});
function fixtureSupabase(){
 function q(){const x={};for(const k of ['select','eq','gte','lt','lte','order','limit','in','is'])x[k]=()=>x;x.then=(a,b)=>Promise.resolve({data:[],error:null}).then(a,b);x.single=x.maybeSingle=()=>Promise.resolve({data:null,error:null});return x;}
 window.VSSupabase={from:()=>q(),rpc:()=>Promise.resolve({data:null,error:null}),auth:{getSession:()=>Promise.resolve({data:{session:null},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}};
 window.VSGate={getNextAppName:()=>null,redirect:()=>false};
}
const stub='('+fixtureSupabase.toString()+')();';
// Mirrors the loader's destructive mount and one-time login URL snapshot.
// The provider-origin iframe is locally fulfilled, not a placement/auth verdict.
function fixtureSealLoader(){
 function scan(){document.querySelectorAll('[data-obelisk-seal]').forEach(el=>{
  if(el.hasAttribute('data-obelisk-mounted'))return;
  el.setAttribute('data-obelisk-mounted','1');
  const target=new URL(el.getAttribute('data-login-url'),location.href).href;
  const frame=document.createElement('iframe');frame.title='Local Obelisk mount fixture';
  frame.src='https://obeliskgate.com/embed/v1/seal?'+new URLSearchParams({rp:el.getAttribute('data-rp'),mode:el.getAttribute('data-mode')||'login',theme:el.getAttribute('data-theme')||'auto',size:'md'});
  frame.dataset.fixtureLoginTarget=target;frame.style.height='208px';frame.style.width='100%';
  el.innerHTML='';el.appendChild(frame);
 });}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();
 window.addEventListener('load',scan);
}
const sealStub='('+fixtureSealLoader.toString()+')();';
async function fixture(run,{denied=false,seal=false,slowEntry=false,identityAvailable=true,pages={}}={}){
 const f=await openFixture(browser,{
  pages:{'/vault-member/':fs.readFileSync('vault-member/index.html','utf8'),'/sign-in/':fs.readFileSync('sign-in/index.html','utf8'),'/investor-portal/login/':fs.readFileSync('investor-portal/login/index.html','utf8'),...pages},
  handlers:[
   {match:u=>u.origin===ORIGIN&&u.pathname==='/api/auth/me',handle:r=>identityAvailable
     ? r.fulfill({json:{ok:true,identity:null}}) : r.fulfill({status:503,json:{ok:false}})},
   {match:u=>/^\/assets\/obelisk-seal-entry(?:\.shell-[^/]+)?\.js$/.test(u.pathname),handle:r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('assets/obelisk-seal-entry.js')})},
   {match:u=>/^\/assets\/member-access(?:\.shell-[^/]+)?\.css$/.test(u.pathname),handle:r=>r.fulfill({contentType:'text/css',body:fs.readFileSync('assets/member-access.css')})},
   {match:u=>seal&&u.origin==='https://obeliskgate.com'&&u.pathname==='/embed/seal.js',handle:r=>r.fulfill({contentType:'application/javascript',body:sealStub})},
   {match:u=>seal&&u.origin==='https://obeliskgate.com'&&u.pathname==='/embed/v1/seal',handle:r=>r.fulfill({contentType:'text/html',body:'<!doctype html><p>Local loader fixture; no authentication or placement verdict.</p>'})},
   {match:u=>/^\/assets\/(?:account-entry|investor-experience)(?:\.shell-[^/]+)?\.js$/.test(u.pathname),handle:async(r,req)=>{if(slowEntry)await new Promise(resolve=>setTimeout(resolve,250));const name=new URL(req.url()).pathname.includes('account-entry')?'account-entry':'investor-experience';return r.fulfill({contentType:'application/javascript',body:fs.readFileSync('assets/'+name+'.js','utf8')});}},
   {match:u=>u.pathname.startsWith('/assets/supabase-client'),handle:r=>r.fulfill({contentType:'application/javascript',body:stub})},
   {match:u=>/^\/vault-member\/[a-zA-Z0-9.-]+\.(?:js|css)$/.test(u.pathname),handle:(r,req)=>{const p=new URL(req.url()).pathname.slice(1);return r.fulfill({contentType:p.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(p)});}}
  ],initScripts:denied?[()=>{Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Denied','SecurityError')}});}]:[]});
 const goto=f.goto;
 f.goto=async url=>{
  await goto(url);
  if(identityAvailable&&new URL(url,ORIGIN).pathname==='/vault-member/') {
   await f.page.locator('#auth-view[data-access="guest"]').waitFor({state:'visible'});
  }
 };
 try{await run(f);}finally{await f.close();}
}
test('member entrance defaults to returning members; shared identity creation keeps website enrollment separate',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/');
  assert.equal(await f.page.locator('#panel-login').isVisible(),true);
  assert.equal(await f.page.locator('#panel-register').isVisible(),false);
  await f.page.click('#tab-register');
  assert.equal(await f.page.locator('#panel-register').isVisible(),true);
  const copy=await f.page.locator('#panel-register').innerText();
  assert.match(copy,/Shared Studio account/i);
  assert.match(copy,/Check current website membership availability/);
  assert.doesNotMatch(copy,/open to everyone|No membership invite/i);
  assert.equal(await f.page.locator('#panel-register a[href="/membership/"]').count(),1);
  assert.equal(await f.page.locator('#auth-view input[type="password"]').count(),0);
  assert.equal(new URL(await f.page.locator('#obelisk-create-account').getAttribute('href'),'https://unit.fixture.test').searchParams.get('intent'),'signup');
 });
});

test('an unavailable Studio identity check offers Vault retry without opening guest signup',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/#register');
  await f.page.locator('#panel-membership-unavailable').waitFor({state:'visible'});
  assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(),false);
  assert.equal(await f.page.locator('#obelisk-create-account').isVisible(),false);
 },{identityAvailable:false});
});

test('member entrance has one sign-in action and passive provider identity with safe late-bound context',async()=>{
 for(const slowEntry of [false,true])await fixture(async f=>{
  const query=new URLSearchParams({next:'/vault-member/passport/?view=progress#achievements',ref:'VaultFriend',auth_error:'bridge_failed',auth_intent:'signin'});
  await f.goto('/vault-member/?'+query+'#login');
  assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(),true);
  assert.equal(await f.page.locator('#login-error').isVisible(),true);
  assert.match(await f.page.locator('#login-error').innerText(),/could not attach/);
  const href=await f.page.locator('#obelisk-sign-in').getAttribute('href'),url=new URL(href,'https://unit.fixture.test');
  assert.equal(url.pathname,'/login');assert.equal(url.searchParams.get('intent'),'signin');
  const target=new URL(url.searchParams.get('return'),'https://unit.fixture.test');
  assert.equal(target.searchParams.get('return'),'/vault-member/passport/?view=progress#achievements');
  assert.equal(target.searchParams.get('ref'),'VaultFriend');assert.equal(target.hash,'#login');
  assert.equal(await f.page.locator('#auth-view [data-obelisk-seal],#auth-view iframe').count(),0);
  assert.equal(f.log.requests.some(r=>r.url.startsWith('https://obeliskgate.com/embed/')),false);
  await f.page.locator('#tab-register').click();assert.equal(await f.page.locator('#panel-register').isVisible(),true);
  await f.page.locator('#tab-login').click();assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(),true);
 },{seal:true,slowEntry});
});

test('investor entrance keeps one primary sign-in with passive provider attribution and prepared private destination',async()=>{
 await fixture(async f=>{
  const next='/investor-portal/documents/?type=legal#record';
  await f.goto('/investor-portal/login/?'+new URLSearchParams({next}));
  await waitFor(async()=>await f.page.locator('[data-obelisk-provider-note]').count()===1);
  const href=await f.page.locator('#investorObeliskSignIn').getAttribute('href');
  assert.equal(new URL(href,'https://unit.fixture.test').searchParams.get('return'),next);
  assert.equal(await f.page.locator('[data-obelisk-seal],iframe').count(),0);
  assert.equal(await f.page.locator('[data-obelisk-provider-note]').innerText(),'One Studio account. Secure sign-in with Obelisk');
  assert.equal(await f.page.locator('[data-obelisk-provider-note] a').getAttribute('href'),'https://obeliskgate.com/');
  assert.equal(await f.page.locator('#investorObeliskSignIn').isVisible(),true);
  assert.equal(await f.page.locator('#investorApplyLink').isVisible(),true);
  assert.equal(f.log.requests.some(r=>r.url.startsWith('https://obeliskgate.com/embed/')),false);
  await f.page.evaluate(()=>window.VSTheme.set('light'));
  assert.equal(await f.page.locator('#investor-theme').inputValue(),'light');
 },{seal:true,slowEntry:true});
});

function sealPage(action='') {return '<!doctype html><html data-theme="dark"><head><script src="/assets/obelisk-seal-entry.js" defer></script></head><body><main>'+action+'<div data-obelisk-seal data-rp="vaultsparkstudios-website" data-mode="login" data-login-url="/login?intent=signin&amp;return=%2Fvault-member%2F"></div></main></body></html>';}

test('only an exact same-origin website login action replaces the duplicate interactive seal',async()=>{
 await fixture(async f=>{
  await f.goto('/duplicate-seal/');
  await waitFor(async()=>await f.page.locator('[data-obelisk-provider-note]').count()===1);
  assert.equal(await f.page.locator('iframe,[data-obelisk-seal]').count(),0);
  assert.equal(await f.page.locator('#owned-login').getAttribute('href'),'/login?intent=signin&return=%2Fvault-member%2F');
  assert.equal(f.log.requests.some(r=>r.url.startsWith('https://obeliskgate.com/embed/')),false);
 },{seal:true,pages:{'/duplicate-seal/':sealPage('<a id="owned-login" href="/login?intent=signin&amp;return=%2Fvault-member%2F">Sign in</a>')}});
});

test('the provider seal remains functional as the sole login action and follows theme changes',async()=>{
 await fixture(async f=>{
  await f.goto('/sole-seal/');const mount=f.page.locator('[data-obelisk-seal]');await mount.locator('iframe').waitFor();
  assert.equal(await f.page.locator('[data-obelisk-provider-note]').count(),0);
  assert.equal(await mount.locator('iframe').getAttribute('data-fixture-login-target'),'https://unit.fixture.test/login?intent=signin&return=%2Fvault-member%2F');
  await f.page.evaluate(()=>{document.documentElement.setAttribute('data-theme','light');window.dispatchEvent(new CustomEvent('vs:theme-changed'));});
  await waitFor(async()=>new URL(await mount.locator('iframe').getAttribute('src')).searchParams.get('theme')==='light');
 },{seal:true,pages:{'/sole-seal/':sealPage('<a href="/login?intent=signup&amp;return=%2Fvault-member%2F">Create account</a>')}});
});

test('tabs support arrow, Home and End navigation with correct focus semantics',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/#login');await f.page.locator('#tab-login').focus();await f.page.keyboard.press('ArrowRight');
  assert.equal(await f.page.locator('#tab-register').getAttribute('aria-selected'),'true');
  assert.equal(await f.page.locator('#tab-register').evaluate(x=>document.activeElement===x),true);
  assert.equal(await f.page.locator('#tab-login').getAttribute('tabindex'),'-1');
  await f.page.keyboard.press('Home');assert.equal(await f.page.locator('#tab-login').getAttribute('aria-selected'),'true');
  await f.page.keyboard.press('End');assert.equal(await f.page.locator('#tab-register').getAttribute('aria-selected'),'true');
 });
});
test('member deep links and referral context survive both provider actions',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/?'+new URLSearchParams({return:'/vault-member/passport/?view=progress#achievements',ref:'VaultFriend'})+'#register');
  for(const id of ['obelisk-sign-in','obelisk-create-account']){
   const u=new URL(await f.page.locator('#'+id).getAttribute('href'),'https://unit.fixture.test');
   assert.equal(u.pathname,'/login');const target=new URL(u.searchParams.get('return'),'https://unit.fixture.test');
   assert.equal(target.pathname,'/vault-member/');assert.equal(target.searchParams.get('return'),'/vault-member/passport/?view=progress#achievements');assert.equal(target.searchParams.get('ref'),'VaultFriend');assert.equal(target.hash,id==='obelisk-create-account'?'#register':'#login');
  }
 });
});
test('unsafe member return destinations are rejected before forming identity links',async()=>{
 await fixture(async f=>{
  for(const value of ['https://evil.example/','//evil.example/','/\\evil.example/','/investor-portal/','/vault-member/\r\nlocation:evil','/vault-member/?return=/vault-member/passport/','/vault-member/#register','/vault-member/passport/?next=/vault-member/']){
   await f.goto('/vault-member/?'+new URLSearchParams({next:value}));
   const u=new URL(await f.page.locator('#obelisk-sign-in').getAttribute('href'),'https://unit.fixture.test');
   assert.equal(u.searchParams.get('return'),'/vault-member/#login',value);
  }
 });
});

test('encoded member handoff stays within the edge return bound',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/?'+new URLSearchParams({next:'/vault-member/passport/?view='+('星'.repeat(200)),ref:'VaultFriend'})+'#register');
  const link=new URL(await f.page.locator('#obelisk-create-account').getAttribute('href'),'https://unit.fixture.test');
  const callback=link.searchParams.get('return');
  assert.ok(callback.length<=1024);
  const root=new URL(callback,'https://unit.fixture.test');
  assert.equal(root.pathname,'/vault-member/');assert.equal(root.searchParams.get('return'),null);
  assert.equal(root.searchParams.get('ref'),'VaultFriend');assert.equal(root.hash,'#register');
 });
});
test('sign-in errors stay in sign-in; creation errors stay in creation without clearing recovery copy',async()=>{
 await fixture(async f=>{
  for(const [intent,panel,error] of [['signin','login','login-error'],['signup','register','reg-error']]){
   await f.goto('/vault-member/?auth_error=bridge_failed&auth_intent='+intent+'#'+(intent==='signup'?'register':'login'));
   assert.equal(await f.page.locator('#panel-'+panel).isVisible(),true);
   assert.match(await f.page.locator('#'+error).innerText(),/could not attach/,JSON.stringify(f.log.errors));
   assert.equal(await f.page.locator('#'+error).isVisible(),true);
  }
 });
});
test('denied session storage preserves visible referral and functioning identity links',async()=>{
 await fixture(async f=>{
  await f.goto('/vault-member/?ref=VaultFriend#register');
  assert.match(await f.page.locator('#referral-banner').innerText(),/VaultFriend/,JSON.stringify(f.log.errors));
  assert.equal(await f.page.locator('#referral-banner').isVisible(),true);
  assert.match(await f.page.locator('#obelisk-create-account').getAttribute('href'),/intent=signup/);
 },{denied:true});
});
test('shared entrance presents distinct spaces and carries safe member context; unsigned errors remain neutral',async()=>{
 await fixture(async f=>{
  await f.goto('/sign-in/?'+new URLSearchParams({return:'/vault-member/passport/',ref:'VaultFriend',auth_error:'state_invalid'}));
  assert.equal(await f.page.locator('.account-door').count(),2);
  await f.page.selectOption('#account-theme','light');
  assert.equal(await f.page.locator('html').getAttribute('data-theme'),'light');
  const member=new URL(await f.page.locator('[data-member-create]').getAttribute('href'),'https://unit.fixture.test');
  assert.equal(member.hash,'#register');assert.equal(member.searchParams.get('return'),'/vault-member/passport/');assert.equal(member.searchParams.get('ref'),'VaultFriend');
  assert.equal(await f.page.locator('[data-investor-signin]').getAttribute('href'),'/investor-portal/login/');
  assert.match(await f.page.locator('#account-recovery-notice').innerText(),/could not be verified/);
  assert.equal(await f.page.locator('#account-recovery-notice').isVisible(),true);
  assert.match(await f.page.locator('.account-door--investor').innerText(),/reviewed separately/);
 });
});
