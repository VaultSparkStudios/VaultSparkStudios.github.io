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
  {match:(u,r)=>u.origin===ORIGIN&&u.pathname.startsWith('/vault-member/')&&!u.pathname.endsWith('/')&&r.method()==='GET',handle:r=>{const file=path.join(ROOT,new URL(r.request().url()).pathname);return fs.existsSync(file)?r.fulfill({contentType:file.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(file)}):r.fulfill({status:404,body:''});}},
 ]});
 try{await f.goto('/vault-member/');await f.page.waitForFunction(()=>typeof showDashboard==='function');await f.page.evaluate(()=>{window.__reviewMember=buildMember({id:'fixture-member',email:'member@example.test'},{username:'Local review',points:10,created_at:'2026-11-01',plan_key:window.__planCase.row,onboarding_completed:true,prefs:{},achievements:[]});showDashboard(window.__reviewMember);});
  await f.page.waitForFunction(expected=>window.__reviewMember.plan_key===expected&&document.getElementById('stat-calcs').textContent==='—',entry.expected);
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
