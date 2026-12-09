// Local presentation fixture only. Never authentication/access evidence.
import fs from 'node:fs';import path from 'node:path';
import { ROOT, ORIGIN, launchBrowser, openFixture } from '../tests/fixtures/browser-harness.mjs';
import {beginVisualCapture,createVisualCaptureDirectory,writeVisualCapture,sealVisualCapture} from './lib/visual-capture-provenance.mjs';
if (process.argv.includes('--help') || process.argv.includes('-h')) { console.log('Usage: node scripts/capture-portal-account-qa.mjs [--smoke]\nLocal account-menu presentation fixtures only; external traffic is blocked.'); process.exit(0); }
const routes=['/vault-member/','/investor-portal/','/investor-portal/profile/','/investor-portal/updates/','/investor-portal/documents/','/investor-portal/message/','/investor-portal/admin/','/investor-portal/apply/','/investor-portal/login/'];
const themes=['dark','light','ambient','warm','cool','lava','high-contrast'];
const fixturePlan=process.argv.find(a=>a.startsWith('--plan='))?.slice(7)||'unknown';
if(!['unknown','free','vault_sparked','vault_sparked_pro'].includes(fixturePlan))throw Error('Unknown local fixture plan');
if(process.argv.includes('--member-only'))routes.splice(1);
const shell=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/shell-manifest.json'),'utf8'));
const files=['assets/account-chip.js','assets/account-chip-loader.js','assets/signed-in-state.js','assets/style.css','assets/investor-theme.css','tests/fixtures/browser-harness.mjs','package-lock.json',...routes.map(r=>r.slice(1)+'index.html'),'scripts/capture-portal-account-qa.mjs'];
files.push('assets/shell-manifest.json',...['accountChip','accountChipLoader','signedInState'].map(key=>shell.assets[key].path));
const provenance=beginVisualCapture(ROOT,files,'scripts/capture-portal-account-qa.mjs (local presentation fixture)');
const dir=createVisualCaptureDirectory(ROOT,path.join(ROOT,'.cache/portal-account-qa'),provenance),shots=[];
const browser=await launchBrowser();
try {for(const width of [1366,390])for(const theme of themes.filter(t=>!process.argv.includes('--smoke')||['dark','light'].includes(t)))for(const route of routes.filter(r=>!process.argv.includes('--smoke')||['/vault-member/','/investor-portal/','/investor-portal/login/','/investor-portal/apply/'].includes(r))){
 const source=fs.readFileSync(path.join(ROOT,route,'index.html'),'utf8');
 const page=source.replace(/<script\b[\s\S]*?<\/script>/gi,t=>/src=["'][^"']*(?:signed-in-state|account-chip-loader)(?:\.shell-[a-f0-9]+)?\.js["']/.test(t)||/src=["'][^"']*theme-toggle/.test(t)?t:'');
 const f=await openFixture(browser,{pages:{[route]:page},contextOptions:{viewport:{width,height:900}},initScripts:[{arg:{theme,fixturePlan},fn:({theme,fixturePlan})=>{
  localStorage.setItem('vs_theme',theme);
  window.VSSupabase={auth:{getSession:async()=>({data:{session:{user:{id:'fixture-member',email:'member@example.test',user_metadata:{display_name:'Local review member'}}}}})},from:table=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:fixturePlan==='unknown'?null:table==='vault_members'?{username:'Local review member',plan_key:fixturePlan}:fixturePlan==='free'?null:{plan:fixturePlan,status:'active',current_period_end:'2099-01-01'},error:null})})})})};
 }}],handlers:[{match:u=>u.origin===ORIGIN&&u.pathname.startsWith('/vault-member/')&&!u.pathname.endsWith('/'),handle:r=>{const fpath=path.join(ROOT,new URL(r.request().url()).pathname);return fs.existsSync(fpath)?r.fulfill({contentType:fpath.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(fpath)}):r.fulfill({status:404,body:''});}}]});
 try {await f.goto(route);await f.page.evaluate(theme=>{localStorage.setItem('vs_theme',theme);for(const node of [document.documentElement,document.body]){node.classList.remove('dark-mode','light-mode','ambient-mode','warm-mode','cool-mode','lava-mode','high-contrast-mode');node.classList.add(theme+'-mode');node.dataset.theme=theme;}const caption=document.createElement('aside');caption.textContent='LOCAL PRESENTATION FIXTURE — no authentication or private-data proof';caption.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#10243a;color:white;padding:4px;font:11px/1.3 system-ui';document.body.append(caption);},theme);
  const chip=f.page.locator('.vs-account-chip');await chip.waitFor();await f.page.waitForFunction(expected=>document.querySelector('.vs-account-chip__tier')?.textContent===expected,({unknown:'ACCOUNT',free:'MEMBER',vault_sparked:'SPARKED',vault_sparked_pro:'ETERNAL'})[fixturePlan]);await chip.click();await f.page.evaluate(()=>document.fonts.ready);await f.page.waitForTimeout(220);
  const geometry=await f.page.locator('.vs-account-menu').evaluate(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,scrollHeight:n.scrollHeight,clientHeight:n.clientHeight,viewport:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth};});
  const file=route.slice(1).replaceAll('/','-')+theme+'-'+width+'.png';const sha256=writeVisualCapture(path.join(dir,file),await f.page.screenshot());
  shots.push({route,theme,viewport:width===1366?'desktop':'mobile',state:'signed-in-account-menu-local-fixture',file,sha256,geometry,errors:f.log.errors,observedTheme:await f.page.evaluate(()=>({stored:localStorage.getItem('vs_theme'),root:document.documentElement.dataset.theme,body:document.body.dataset.theme}))});
 }finally{await f.close();}
}}finally{await browser.close();}
const manifest=sealVisualCapture(ROOT,dir,provenance,shots,files);fs.writeFileSync('.cache/portal-account-qa-latest.json',JSON.stringify({directory:dir,captures:shots.length,defects:shots.filter(s=>s.geometry.left<0||s.geometry.right>s.geometry.viewport||s.geometry.overflow||s.errors.length),manifest:dir+'/manifest.json'},null,2));console.log(JSON.stringify({directory:dir,captures:shots.length}));
fs.copyFileSync('.cache/portal-account-qa-latest.json','.cache/portal-account-qa-'+fixturePlan+'-latest.json');
