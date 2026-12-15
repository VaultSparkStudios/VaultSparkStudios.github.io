// Local component contracts only; no real identity or authorization evidence.
import fs from 'node:fs';import path from 'node:path';
import test from 'node:test';import assert from 'node:assert/strict';
import {ROOT,ORIGIN,launchBrowser,openFixture} from './fixtures/browser-harness.mjs';
const cases=[
 {name:'Free',row:'free',sub:null,expected:'free'},
 {name:'existing exact-plan grant',row:'vault_sparked',sub:null,expected:'vault_sparked'},
 {name:'active subscription',row:'free',sub:{plan:'vault_sparked',status:'active',current_period_end:'2099-01-01'},expected:'vault_sparked'},
 {name:'active Eternal',row:'free',sub:{plan:'vault_sparked_pro',status:'active',current_period_end:'2099-01-01'},expected:'vault_sparked_pro'},
 {name:'expired subscription overrides old member grant',row:'vault_sparked_pro',sub:{plan:'vault_sparked_pro',status:'active',current_period_end:'2000-01-01'},expected:'free'},
 {name:'canceled subscription overrides old member grant',row:'vault_sparked_pro',sub:{plan:'vault_sparked_pro',status:'canceled'},expected:'free'},
 {name:'subscription lookup failure',row:'vault_sparked_pro',sub:null,queryError:true,expected:'free'},
];

// Real portal scripts with local display-only identity/data adapters. Never auth proof.
async function vaultHomeFixture(mode, run) {
 const browser=await launchBrowser();
 const f=await openFixture(browser,{pages:{'/vault-member/':fs.readFileSync('vault-member/index.html','utf8')},initScripts:[{arg:mode,fn:mode=>{
  localStorage.setItem('vs_cookie_consent','declined');localStorage.setItem('vs_onboarding_done','1');localStorage.setItem('vs_visit_count','10');
  window.__homeWrites=[];window.__homeUid='local-one';window.__homeWriteError=false;
  window.VSGate={getNextAppName:()=>null};
  const user=()=>({id:window.__homeUid,email:'local@example.test',user_metadata:{},identities:[]});
  const delayed = mode === 'delayed-member';
  const member = { username:'Local member', points:60, plan_key:'free', created_at:'2026-10-01',
    onboarding_completed:true, prefs:{}, achievements:[] };
  const query=table=>{const q={};for(const k of ['select','order','limit','gte','lt','lte','in','is','range','or','not','match','contains'])q[k]=()=>q;q.eq=(key,value)=>{q.filter={key,value};return q;};q.update=payload=>{q.writing=true;q.payload=payload;window.__homeWrites.push({table,payload});return q;};q.then=(a,b)=>(q.writing&&q.payload.prefs?.vault_favorites&&window.__homeHold?new Promise(resolve=>{window.__homePendingWrite=q.payload;window.__homeResolve=()=>resolve({data:[{id:q.filter.value}],error:null});}):Promise.resolve({data:q.writing&&!window.__homeZeroRows?[{id:window.__homeWrongId?'wrong-member':q.filter.value}]:[],error:window.__homeWriteError?{message:'Local unavailable'}:null})).then(a,b);q.single=q.maybeSingle=async()=>({data:delayed && table==='vault_members' ? member : null,error:null});return q;};
  if (mode.startsWith('no-sdk')) return;
  window.VSSupabase={
   removeChannel:()=>{},from:query,
   rpc:async name=>{
    if(name!=='get_member_bootstrap') return {data:null,error:null};
    if(delayed) return new Promise(resolve => { window.__finishMemberBootstrap = () => resolve({data:{member},error:null}); });
    if(mode==='throw') throw Error('Local unavailable');
    if(mode==='transport') return {data:null,error:{message:'Local unavailable'}};
    return {data:mode==='null'?null:{error:mode==='no-member'?'no_member':'not_authenticated'},error:null};
   },
   functions:{invoke:async (name,options)=>{
    if(delayed && name==='account-data' && options.body.action==='status') {
     return new Promise(resolve => { window.__finishMembershipStatus = () => resolve({data:{job:null},error:null}); });
    }
    return {data:{job:null},error:null};
   }},
   auth:{
    getSession:async()=>({data:{session:['guest','missing-data-session'].includes(mode)?null:{user:user()}},error:null}),
    onAuthStateChange:callback=>{window.__portalSdkEvent=callback;return {data:{subscription:{unsubscribe(){}}}};},
   },
   channel:()=>({on(){return this},subscribe(){return this}}),
  };
 }}],handlers:[
  {match:u=>/\/assets\/(?:supabase-client(?:\.shell-[^/]+)?|identity)\.js$/.test(u.pathname),handle:r=>r.fulfill({contentType:'application/javascript',body:'/* isolated fixture adapters */'})},
  {match:u=>u.origin===ORIGIN&&u.pathname==='/api/auth/me',handle:r=>r.fulfill({json:{ok:true,identity:
    ['guest','no-sdk-guest'].includes(mode)?null:{sub:'local-studio',supabaseUserId:'local-one'}}})},
  {match:u=>u.origin===ORIGIN&&u.pathname==='/api/changelog-narrative.json',handle:r=>r.fulfill({json:{entries:[]}})},
  {match:(u,r)=>u.origin===ORIGIN&&r.method()==='GET'&&/^\/(vault-member|api|data)\//.test(u.pathname)&&!u.pathname.endsWith('/'),handle:r=>{const pathname=new URL(r.request().url()).pathname.replace(/\.shell-[a-f0-9]+(?=\.(js|css)$)/,'');const file=path.resolve(ROOT,'.'+pathname);if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''});return r.fulfill({contentType:pathname.endsWith('.css')?'text/css':pathname.endsWith('.json')?'application/json':'application/javascript',body:fs.readFileSync(file)});}}
 ]});try{await f.goto('/vault-member/');await f.page.waitForFunction(()=>typeof showDashboard==='function');await run(f);}finally{await f.close();await browser.close();}
}
test('a signed-in header keeps the member entry in the opening state through both profile checks', async () => vaultHomeFixture('delayed-member', async f => {
  await f.page.waitForFunction(() => typeof window.__finishMembershipStatus === 'function' &&
    document.querySelector('.vs-account-chip__tier')?.textContent === 'MEMBER');
  const checking = f.page.getByRole('status').filter({ hasText:'Opening your Vault.' });
  async function assertOpening() {
    assert.equal(await checking.isVisible(), true);
    assert.equal(await f.page.getByRole('tablist', { name:'Member account' }).isVisible(), false);
    assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(), false);
    assert.equal(await f.page.locator('#obelisk-create-account').isVisible(), false);
    assert.equal(await f.page.locator('#dashboard-view').isVisible(), false);
  }
  await assertOpening();
  await f.page.evaluate(() => { location.hash = 'register'; switchTab('register'); window.__finishMembershipStatus(); });
  await f.page.waitForFunction(() => typeof window.__finishMemberBootstrap === 'function');
  await assertOpening();
  await f.page.evaluate(() => { location.hash = 'login'; switchTab('login'); });
  await assertOpening();
  await f.page.evaluate(() => window.__finishMemberBootstrap());
  await f.page.locator('#dashboard-view').waitFor({ state:'visible' });
  assert.equal(await f.page.locator('#profile-username').textContent(), 'Local member');
  assert.equal(await checking.isVisible(), false);
}));

test('guest entry reveals sign in and honors the create-account link after resolving the session', async () => vaultHomeFixture('guest', async f => {
  await f.page.locator('#obelisk-sign-in').waitFor({ state:'visible' });
  assert.equal(await f.page.locator('#panel-membership-checking').isVisible(), false);
  await f.page.locator('#switch-to-register-link').click();
  await f.page.locator('#obelisk-create-account').waitFor({ state:'visible' });
}));

test('a confirmed guest can reach delegated signup with the data SDK unavailable', async () => vaultHomeFixture('no-sdk-guest', async f => {
  await f.page.locator('#obelisk-sign-in').waitFor({ state:'visible' });
  await f.page.locator('#switch-to-register-link').click();
  await f.page.locator('#obelisk-create-account').waitFor({ state:'visible' });
}));

for (const mode of ['missing-data-session', 'no-sdk-signed-in']) {
  test(`an active Studio identity gets a Vault retry with ${mode}`, async () => vaultHomeFixture(mode, async f => {
    await f.page.locator('#panel-membership-unavailable').waitFor({ state:'visible' });
    assert.equal(await f.page.locator('#auth-view').getAttribute('data-access'), 'unavailable');
    assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(), false);
    assert.equal(await f.page.locator('#obelisk-create-account').isVisible(), false);
  }));
}

test('losing the data session after the dashboard opens never shows the guest form while Studio sign-in persists', async () => vaultHomeFixture('delayed-member', async f => {
  await f.page.waitForFunction(() => typeof window.__finishMembershipStatus === 'function');
  await f.page.evaluate(() => window.__finishMembershipStatus());
  await f.page.waitForFunction(() => typeof window.__finishMemberBootstrap === 'function');
  await f.page.evaluate(() => window.__finishMemberBootstrap());
  await f.page.locator('#dashboard-view').waitFor({ state:'visible' });
  await f.page.evaluate(() => window.__portalSdkEvent('SIGNED_OUT', null));
  await f.page.locator('#panel-membership-unavailable').waitFor({ state:'visible' });
  assert.equal(await f.page.locator('#dashboard-view').isVisible(), false);
  assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(), false);
}));

test('verified profile setup hides all guest credentials and hash links cannot bring them back',async()=>vaultHomeFixture('no-member',async f=>{
 await f.page.locator('#panel-oauth-complete').waitFor({state:'visible'});
 assert.equal(await f.page.locator('.auth-tabs').isVisible(),false);
 assert.equal(await f.page.locator('#obelisk-sign-in').isVisible(),false);
 assert.equal(await f.page.locator('#nav-signin-link').isVisible(),false);
 await f.page.evaluate(()=>{location.hash='login';switchTab('register');});
 assert.equal(await f.page.locator('#panel-oauth-complete').isVisible(),true);
 assert.equal(await f.page.locator('#panel-register').isVisible(),false);
 assert.equal(await f.page.locator('#oauth-complete-form').isVisible(),true);
 assert.equal(await f.page.evaluate(()=>window.__homeWrites.length),0);
}));
test('late favorite write cannot update a different account or claim it synced',async()=>vaultHomeFixture('no-member',async f=>{
 await f.page.locator('#panel-oauth-complete').waitFor({state:'visible'});
 await f.page.evaluate(()=>{showDashboard(buildMember({id:'local-one',email:'local@example.test'},{username:'First member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{},achievements:[]}));window.__homeHold=true;});
 await f.page.locator('#vault-customize').click();await f.page.locator('#vault-destinations [data-vault-save="area:games"]').click();
 await f.page.waitForFunction(()=>typeof window.__homeResolve==='function');
 assert.deepEqual(await f.page.evaluate(()=>window.__homePendingWrite.prefs.vault_favorites),['area:games']);
 await f.page.evaluate(()=>{window.__homeUid='local-two';showDashboard(buildMember({id:'local-two',email:'second@example.test'},{username:'Second member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{},achievements:[]}));window.__homeResolve();});
 await f.page.waitForTimeout(30);
 assert.equal(await f.page.locator('#vault-saved [data-vault-save]').count(),0);
 assert.doesNotMatch(await f.page.locator('#vault-save-status').textContent(),/Saved to your member account/);
 assert.match(await f.page.locator('#vault-home-greeting').textContent(),/Second member/);
}));
for(const mode of ['transport','throw','null','not-authenticated'])test(`bootstrap ${mode} refuses profile creation and shows a signed-in retry`,async()=>vaultHomeFixture(mode,async f=>{
 await f.page.locator('#panel-membership-unavailable').waitFor({state:'visible'});
 assert.equal(await f.page.locator('#oauth-complete-form').isVisible(),false);
 assert.equal(await f.page.locator('.auth-tabs').isVisible(),false);
 assert.equal(await f.page.locator('#panel-membership-unavailable .auth-submit').getAttribute('href'),'/vault-member/');
 assert.equal(await f.page.evaluate(()=>window.__homeWrites.length),0);
}));
for(const failure of ['ZeroRows','WrongId'])test(`favorite update ${failure} cannot claim account synchronization`,async()=>vaultHomeFixture('no-member',async f=>{
 await f.page.locator('#panel-oauth-complete').waitFor({state:'visible'});
 await f.page.evaluate(failure=>{showDashboard(buildMember({id:'local-one',email:'local@example.test'},{username:'Local member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{},achievements:[]}));window['__home'+failure]=true;},failure);
 await f.page.locator('#vault-customize').click();await f.page.locator('#vault-destinations [data-vault-save="area:games"]').click();
 await f.page.locator('#vault-save-retry').waitFor({state:'visible'});
 assert.match(await f.page.locator('#vault-save-status').textContent(),/could not be confirmed/);
 assert.deepEqual(await f.page.evaluate(()=>JSON.parse(localStorage.getItem('vs_vault_favorites_pending_local-one'))),['area:games']);
 await f.page.evaluate(failure=>{window['__home'+failure]=false;},failure);await f.page.locator('#vault-save-retry').click();
 await f.page.waitForFunction(()=>document.getElementById('vault-save-status').textContent.includes('Saved to your member account'));
 assert.equal(await f.page.evaluate(()=>localStorage.getItem('vs_vault_favorites_pending_local-one')),null);
}));

test('profile retry preserves safe member handoff and referral but drops stale authentication context',async()=>vaultHomeFixture('transport',async f=>{
 await f.page.locator('#panel-membership-unavailable').waitFor({state:'visible'});
 const href=await f.page.evaluate(()=>{history.replaceState(null,'','/vault-member/?return='+encodeURIComponent('/vault-member/passport/?view=card')+'&ref=Studio_7&code=stale&state=stale&auth_error=flow_expired#login');showAuth('unavailable');return document.querySelector('#panel-membership-unavailable .auth-submit').getAttribute('href');});
 const next=new URL(href,ORIGIN);assert.equal(next.searchParams.get('return'),'/vault-member/passport/?view=card');assert.equal(next.searchParams.get('ref'),'Studio_7');assert.deepEqual([...next.searchParams.keys()],['return','ref']);assert.equal(next.hash,'');
 for(const raw of ['//foreign.test/vault-member/passport/','https://foreign.test/','/vault-member/passport/?code=stale','/vault-member/?return=nested']){
  const rejected=await f.page.evaluate(raw=>{history.replaceState(null,'','/vault-member/?return='+encodeURIComponent(raw)+'&ref=bad%21');showAuth('unavailable');return document.querySelector('#panel-membership-unavailable .auth-submit').getAttribute('href');},raw);
  assert.equal(rejected,'/vault-member/');
 }
}));

test('member home saves bounded favorites through account preferences and truthfully handles sync failure',async()=>vaultHomeFixture('no-member',async f=>{
 await f.page.locator('#panel-oauth-complete').waitFor({state:'visible'});
 await f.page.evaluate(()=>showDashboard(buildMember({id:'local-one',email:'local@example.test'},{username:'Local member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{},achievements:[]})));
 await f.page.locator('#vault-customize').click();
 const star=f.page.locator('#vault-destinations [data-vault-save="area:games"]');
 await star.click();await f.page.waitForFunction(()=>document.getElementById('vault-save-status').textContent.includes('Saved to your member account'));
 assert.equal(await f.page.locator('#vault-saved [data-vault-save="area:games"]').getAttribute('aria-pressed'),'true');
 assert.equal(await f.page.evaluate(()=>document.activeElement.dataset.vaultSave),'area:games','saving keeps keyboard focus on the same destination control');
 const written=await f.page.evaluate(()=>window.__homeWrites.filter(x=>x.payload.prefs?.vault_favorites).at(-1));
 assert.equal(written.table,'vault_members');assert.deepEqual(written.payload.prefs.vault_favorites,['area:games']);
 await f.page.evaluate(()=>{window.__homeWriteError=true;});
 await f.page.locator('#vault-destinations [data-vault-save="area:projects"]').click();
 await f.page.locator('#vault-save-retry').waitFor({state:'visible'});
 assert.match(await f.page.locator('#vault-save-status').textContent(),/could not be confirmed/);
 assert.equal(await f.page.locator('#vault-saved [data-vault-save="area:projects"]').count(),1);
 await f.page.evaluate(()=>showDashboard(buildMember({id:'local-one',email:'local@example.test'},{username:'Local member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{vault_favorites:['area:games']},achievements:[]})));
 assert.equal(await f.page.locator('#vault-saved [data-vault-save="area:projects"]').count(),1,'unconfirmed same-account device choices survive a fresh server projection');
 await f.page.evaluate(()=>{window.__homeWriteError=false;});await f.page.locator('#vault-save-retry').click();
 await f.page.waitForFunction(()=>document.getElementById('vault-save-retry').hidden);
 await f.page.evaluate(()=>{window.__homeUid='local-two';showDashboard(buildMember({id:'local-two',email:'second@example.test'},{username:'Second local member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{},achievements:[]}));});
 assert.equal(await f.page.locator('#vault-saved [data-vault-save]').count(),0,'another account never sees the first account favorites');
 assert.match(await f.page.locator('#vault-home-greeting').textContent(),/Second local member/);
 await f.page.evaluate(()=>showDashboard(buildMember({id:'local-two',email:'second@example.test'},{username:'Second local member',points:10,plan_key:'free',created_at:'2026-10-01',prefs:{vault_favorites:['area:news']},achievements:[]})));
 assert.equal(await f.page.locator('#vault-saved [data-vault-save="area:news"]').count(),1,'account preferences restore favorites without a device backup');
}));

test('signed-in workspace shows identity and gives every ordinary section an accessible destination', async () => vaultHomeFixture('no-member', async f => {
  await f.page.locator('#panel-oauth-complete').waitFor({ state: 'visible' });
  await f.page.emulateMedia({ reducedMotion: 'reduce' });
  await f.page.evaluate(() => {
    localStorage.setItem('vs_active_tab_local-one', 'retired-section');
    showDashboard(buildMember({ id:'local-one', email:'local@example.test' }, {
      username:'A very long local member name for responsive review', points:60, plan_key:'free',
      created_at:'2026-10-01', onboarding_completed:true, prefs:{}, achievements:[],
    }));
  });
  const leaf = name => f.page.locator('#tab-dash-' + name);
  const panel = name => f.page.locator('#dash-pane-' + name);
  assert.equal(await f.page.locator('#profile-username').isVisible(), true);
  assert.equal(await f.page.locator('#profile-rank-badge').isVisible(), true);
  assert.equal(await f.page.locator('[aria-labelledby="rank-progress-label"]').isVisible(), true);
  assert.equal(await leaf('dashboard').getAttribute('aria-selected'), 'true');
  const names = ['dashboard','archive','challenges','earlyaccess','polls','following','seasonpass','treasury','chronicle','settings'];
  assert.equal(await f.page.getByRole('tablist', { name:'Member workspace' }).getByRole('tab').count(), names.length);
  await leaf('dashboard').focus();
  await f.page.keyboard.press('ArrowRight');
  assert.equal(await leaf('archive').getAttribute('aria-selected'), 'true');
  assert.equal(await f.page.evaluate(() => document.activeElement.id), 'tab-dash-archive');
  await f.page.keyboard.press('End');
  assert.equal(await leaf('settings').getAttribute('aria-selected'), 'true');
  await f.page.keyboard.press('Home');
  assert.equal(await leaf('dashboard').getAttribute('aria-selected'), 'true');
  await f.page.evaluate(() => { location.hash = 'treasury'; });
  await panel('treasury').waitFor({ state:'visible' });
  await f.page.evaluate(() => { location.hash = 'admin'; });
  assert.equal(await f.page.locator('#tab-dash-admin').count(), 0);
  assert.equal(await panel('treasury').isVisible(), true);
  await f.page.emulateMedia({ reducedMotion:'reduce' });
  for (const width of [320, 430, 1280]) {
    await f.page.setViewportSize({ width, height:820 });
    // Simulate a narrow header that grows beyond its nominal height after text wraps.
    await f.page.locator('.site-header .nav').evaluate((nav, width) => {
      nav.style.minHeight = width === 320 ? '180px' : '';
    }, width);
    if (width === 320) await f.page.waitForFunction(() =>
      document.querySelector('.site-header').getBoundingClientRect().height >= 180);
    for (const name of names) {
      await leaf(name).click();
      assert.equal(await leaf(name).getAttribute('aria-controls'), 'dash-pane-' + name);
      assert.equal(await panel(name).getAttribute('aria-labelledby'), 'tab-dash-' + name);
      assert.equal(await f.page.locator('#dashboard-view [role="tabpanel"]:visible').count(), 1);
      assert.equal(await panel(name).isVisible(), true, name + ' is visible at ' + width + 'px');
      if (name === 'seasonpass') await panel(name).getByText(/100 distinct Vault Members/).waitFor({ state:'visible' });
      await f.page.waitForFunction(() => {
        const header = document.querySelector('.site-header')?.getBoundingClientRect();
        const nav = document.querySelector('.member-nav')?.getBoundingClientRect();
        return header && nav && nav.top >= header.bottom - 1 && nav.top < window.innerHeight;
      }, null, { timeout:2500 }).catch(error => {
        throw new Error('The ' + name + ' tab did not clear the sticky header at ' + width + 'px', { cause:error });
      });
    }
    const overflow = await f.page.locator('.member-nav').evaluate(nav => nav.scrollWidth - nav.clientWidth);
    assert.ok(overflow <= 1, 'all member sections fit at ' + width + 'px');
  }
  await f.page.locator('.member-actions').getByRole('button', { name:'Saved destinations' }).click();
  assert.equal(await panel('dashboard').isVisible(), true);
  assert.equal(await f.page.evaluate(() => document.activeElement.id), 'vault-saved-heading');
  await f.page.evaluate(() => showAuth('guest'));
  assert.equal(await f.page.locator('#dashboard-view').isVisible(), false);
  assert.equal(await f.page.evaluate(() => switchDashTab('settings')), false);
}));


test('member tabs remain below the sticky header when the profile reflows after scrolling', { timeout:12000 }, async () => vaultHomeFixture('no-member', async f => {
  await f.page.setViewportSize({ width:320, height:820 });
  await f.page.emulateMedia({ reducedMotion:'reduce' });
  await f.page.locator('#panel-oauth-complete').waitFor({ state:'visible' });
  await f.page.evaluate(() => {
    showDashboard(buildMember({ id:'local-one', email:'local@example.test' }, {
      username:'Local member', points:60, plan_key:'free', created_at:'2026-10-01',
      onboarding_completed:true, prefs:{}, achievements:[],
    }));
    document.querySelector('.site-header .nav').style.minHeight = '180px';
    document.documentElement.style.overflowAnchor = 'none';
    const masthead = document.querySelector('.dashboard-header');
    masthead.style.paddingBottom = '5rem';
    window.__memberReflow = new Promise(resolve => {
      document.getElementById('tab-dash-dashboard').addEventListener('click', () => {
        const scrollTo = window.scrollTo;
        window.scrollTo = function (...args) {
          window.scrollTo = scrollTo;
          scrollTo.apply(window, args);
          requestAnimationFrame(() => {
            masthead.style.paddingBottom = '0px';
            requestAnimationFrame(() => requestAnimationFrame(() => {
              const header = document.querySelector('.site-header').getBoundingClientRect();
              const memberNav = document.querySelector('.member-nav').getBoundingClientRect();
              resolve({ headerBottom:header.bottom, tabsTop:memberNav.top, viewportHeight:innerHeight });
            }));
          });
        };
      }, { once:true });
    });
  });
  await f.page.locator('#tab-dash-dashboard').click();
  const geometry = await f.page.evaluate(() => window.__memberReflow);
  assert.ok(geometry.headerBottom >= 180);
  assert.ok(geometry.tabsTop >= geometry.headerBottom && geometry.tabsTop < geometry.viewportHeight,
    'Tab clearance after the profile reflow: ' + JSON.stringify(geometry));
}));

test('signed-in workspace keeps Vault Command bound to the locally approved member', async () => vaultHomeFixture('no-member', async f => {
  await f.page.locator('#panel-oauth-complete').waitFor({ state:'visible' });
  await f.page.evaluate(() => {
    const rpc = VSSupabase.rpc;
    VSSupabase.rpc = name => name === 'is_vault_admin'
      ? Promise.resolve({ data:true, error:null }) : rpc(name);
    const account = id => ({ id, email:'local@example.test' });
    const profile = username => ({ username, points:60, plan_key:'free', created_at:'2026-10-01', prefs:{}, achievements:[] });
    window.__localMember = (id, username) => showDashboard(buildMember(account(id), profile(username)));
    window.__localMember('local-one', 'vaultspark');
  });
  const admin = f.page.getByRole('tab', { name:'Vault Command' });
  await admin.waitFor({ state:'visible' });
  await admin.click();
  assert.equal(await f.page.locator('#dash-pane-admin').isVisible(), true);
  await f.page.evaluate(() => window.__localMember('local-two', 'Another member'));
  assert.equal(await admin.count(), 0);
  assert.equal(await f.page.locator('#dash-pane-admin').count(), 0);
  assert.equal(await f.page.evaluate(() => switchDashTab('admin')), false);
}));

for(const entry of cases)test(`portal plan display: ${entry.name}`,async()=>{
 const browser=await launchBrowser();
 const f=await openFixture(browser,{pages:{'/vault-member/':fs.readFileSync('vault-member/index.html','utf8')},initScripts:[{arg:entry,fn:entry=>{
  const user={id:'fixture-member',email:'member@example.test'};window.__planCase=entry;
  localStorage.setItem('vs_theme','dark');localStorage.setItem('vs_cookie_consent','declined');
  window.VSIdentity={getSession:async()=>({userId:user.id,email:user.email})};
  const query=table=>{const q={};for(const k of ['select','eq','order','limit','gte','lt','lte','in','is','range','or','not','match','contains'])q[k]=()=>q;q.then=(a,b)=>Promise.resolve({data:[],error:null}).then(a,b);q.single=q.maybeSingle=async()=>({data:table==='subscriptions'?entry.sub:null,error:table==='subscriptions'&&entry.queryError?{message:'Local query unavailable'}:null});return q;};
  window.VSSupabase={from:query,rpc:async()=>({data:null,error:{message:'Local stats unavailable'}}),auth:{getSession:async()=>({data:{session:{user}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},channel:()=>({on(){return this},subscribe(){return this}})};
 }}],handlers:[
  {match:u=>/\/assets\/(?:supabase-client(?:\.shell-[^/]+)?|identity)\.js$/.test(u.pathname),handle:r=>r.fulfill({contentType:'application/javascript',body:'/* keep local adapters */'})},
  {match:(u,r)=>u.origin===ORIGIN&&u.pathname.startsWith('/vault-member/')&&!u.pathname.endsWith('/')&&r.method()==='GET',handle:r=>{const file=path.join(ROOT,new URL(r.request().url()).pathname.replace(/\.shell-[a-f0-9]+(?=\.(js|css)$)/,''));return fs.existsSync(file)?r.fulfill({contentType:file.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(file)}):r.fulfill({status:404,body:''});}},
 ]});
 try{await f.goto('/vault-member/');await f.page.waitForFunction(()=>typeof showDashboard==='function');await f.page.evaluate(()=>{window.__reviewMember=buildMember({id:'fixture-member',email:'member@example.test'},{username:'Local review',points:10,created_at:'2026-11-01',plan_key:window.__planCase.row,onboarding_completed:true,prefs:{},achievements:[]});showDashboard(window.__reviewMember);});
  await f.page.waitForFunction(expected=>window.__reviewMember.plan_key===expected&&document.getElementById('stat-calcs').textContent==='—',entry.expected);
  await f.page.locator('#vault-profile-details > summary').click();
  assert.equal(await f.page.locator('#profile-sparked-badge').isVisible(),entry.expected!=='free');
  assert.equal(await f.page.locator('#profile-avatar').evaluate(n=>n.classList.contains('pro-theme')),entry.expected==='vault_sparked_pro');
  assert.equal(await f.page.locator('#stat-ledger').textContent(),'—');
  if(entry.name==='Free') {
    await f.page.evaluate(()=>loadClassifiedArchive());
    assert.equal(await f.page.locator('#archive-access-badge').textContent(),'Archive unavailable','failed archive read clears its loading status');
    const before=f.log.requests.length;
    await f.page.evaluate(async()=>{
      const original=VSSupabase.auth.getSession,pending=[];
      VSSupabase.auth.getSession=()=>new Promise(resolve=>pending.push(resolve));
      const stale=[loadIgnisQuotaMeter('vault_sparked_pro'),loadEternalIntelligencePanel('vault_sparked_pro')];
      await loadIgnisQuotaMeter('free');await loadEternalIntelligencePanel('free');
      pending.forEach(resolve=>resolve({data:{session:{user:{id:'fixture-member'}}}}));
      await Promise.all(stale);VSSupabase.auth.getSession=original;
    });
    assert.match(await f.page.locator('#ignisQuotaHint').textContent(),/Ask IGNIS opens with VaultSparked/);
    assert.match(await f.page.locator('#eternal-intelligence-content').textContent(),/Your Free membership/);
    assert.equal(f.log.requests.slice(before).some(r=>/eternal-intelligence|ask-ignis/.test(r.url)),false,'superseded paid rendering never starts a provider request');
    const contrast=await f.page.evaluate(()=>{
      for(const node of [document.documentElement,document.body]){node.classList.remove('dark-mode');node.classList.add('light-mode');node.dataset.theme='light';}
      const el=document.querySelector('.stat-row .value'),panel=el.closest('.dash-panel');
      const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
      const luminance=c=>c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
      const a=luminance(rgb(getComputedStyle(el).color)),b=luminance(rgb(getComputedStyle(panel).backgroundColor));
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    assert.ok(contrast>=4.5,`light-theme statistics text contrast is ${contrast}`);
  }
 }finally{await f.close();await browser.close();}
});
