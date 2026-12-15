const {test,expect}=require('@playwright/test');
const ROUTE='/news/2026-10-06/anthropic-subscriptions-offer-5x-more-value-than-openai/';
test('artwork precedes prose; separate image threads load on request and do not move desktop prose',async({page},testInfo)=>{
 const diagnostics={scripts:[],imageGets:[],pageErrors:[]};
 const errorNames=new Set(['Error','TypeError','ReferenceError','SyntaxError','RangeError','URIError','EvalError','AggregateError','DOMException','SecurityError','NetworkError','AbortError','TimeoutError']);
 page.on('pageerror',error=>{if(diagnostics.pageErrors.length<10)diagnostics.pageErrors.push({name:errorNames.has(error.name)?error.name:'OtherError'});});
 page.on('request',request=>{const path=new URL(request.url()).pathname;if(/^\/assets\/desk-comments(?:\.shell-[a-f0-9]{8,64})?\.js$/.test(path)&&diagnostics.scripts.length<12)diagnostics.scripts.push({event:'request',path});});
 page.on('response',response=>{const path=new URL(response.url()).pathname;if(/^\/assets\/desk-comments(?:\.shell-[a-f0-9]{8,64})?\.js$/.test(path)&&diagnostics.scripts.length<12)diagnostics.scripts.push({event:'response',path,status:response.status()});});
 const requests=[],posts=[];
 await page.route('**/v/desk-comments?*',async r=>{const slug=new URL(r.request().url()).searchParams.get('slug');requests.push(slug);await r.fulfill({json:{ok:true,slug,count:0,comments:[]}});if(diagnostics.imageGets.length<12)diagnostics.imageGets.push({image:slug?.includes('/art-')===true,status:200});});
 await page.route('**/v/desk-comments',async r=>{posts.push(r.request().postDataJSON());await r.fulfill({status:202,json:{ok:true,status:'held',message:'Your comment is waiting for review.'}})});
 try{
 await page.setViewportSize({width:1366,height:900});
 await page.goto(ROUTE);
 const stage=page.locator('.desk-art-stage').first(),story=page.locator('#story');
 expect((await stage.boundingBox()).y).toBeLessThan((await story.boundingBox()).y);
 const image=page.locator('[data-comment-target="editorial-illustration-1"]'),cartoon=page.locator('[data-comment-target="satire-cartoon"]');
 const imageSlug=await image.getAttribute('data-slug'),cartoonSlug=await cartoon.getAttribute('data-slug');
 expect(imageSlug).toMatch(/^2026-10-06\/art-[a-f0-9]{32}$/);expect(cartoonSlug).not.toBe(imageSlug);
 expect(await page.locator('#community').getAttribute('data-slug')).not.toBe(imageSlug);
 expect(requests).not.toContain(imageSlug);
 const proseY=()=>page.locator('.desk-tldr').evaluate(e=>e.getBoundingClientRect().top+scrollY);
 const before=await proseY();
 await page.getByText('Comment on the illustration',{exact:true}).click();
 await expect(image.locator('textarea')).toBeVisible();expect(requests).toContain(imageSlug);expect(requests).not.toContain(cartoonSlug);
 expect(Math.abs(await proseY()-before)).toBeLessThan(20);
 await page.evaluate(()=>{window.VSCsrf={getToken:()=>Promise.resolve('test.csrf')};window.VSTurnstile={getToken:()=>Promise.resolve('test.turnstile')};});
 await image.locator('textarea').fill('The illustration captures the contrast well.');
 await image.getByLabel('Display name',{exact:true}).fill('Reader');
 await image.getByRole('button',{name:'Post comment',exact:true}).click();
 await expect(image.getByRole('status').filter({hasText:'waiting for review'})).toBeVisible();
 expect(posts[0].slug).toBe(imageSlug);
 await page.getByText('Comment on the cartoon',{exact:true}).click();await expect(cartoon.locator('textarea')).toBeVisible();expect(requests).toContain(cartoonSlug);
 const community=page.locator('#community');await community.scrollIntoViewIfNeeded();
 await community.locator('textarea').fill('The sources help distinguish the claim from the commentary.');
 await community.getByLabel('Display name',{exact:true}).fill('Reader');
 await page.evaluate(()=>{window.VSTurnstile.getToken=slot=>{window.challengeThread=slot.closest('[data-desk-comments]').getAttribute('data-slug');return Promise.resolve('test.turnstile')}});
 await community.getByRole('button',{name:'Post comment',exact:true}).click();
 await expect(community.getByRole('status').filter({hasText:'waiting for review'})).toBeVisible();
 expect(await page.evaluate(()=>window.challengeThread)).toBe(await community.getAttribute('data-slug'));
 await expect(cartoon.locator('textarea')).toBeHidden();
 }catch(error){
  try{
   diagnostics.state=await page.evaluate(()=>{const section=document.querySelector('[data-comment-target="editorial-illustration-1"]'),composer=section?.querySelector('textarea');return {sectionExists:!!section,detailsOpen:section?.closest('details')?.open??null,ready:section?.getAttribute('data-desk-comments-ready')==='true',composerExists:!!composer,composerHidden:composer?composer.hidden||!!composer.closest('[hidden]')||getComputedStyle(composer).display==='none'||getComputedStyle(composer).visibility==='hidden':null,afterPaint:window.VSAfterPaint?{started:window.VSAfterPaint.started===true,done:window.VSAfterPaint.done===true}:null};});
   console.error('Desk artwork failure state: '+JSON.stringify(diagnostics));
   await testInfo.attach('desk-artwork-failure-state',{body:JSON.stringify(diagnostics,null,2),contentType:'application/json'});
  }catch{ /* Diagnostics must never replace the original assertion failure. */ }
  throw error;
 }
});
test('mobile artwork fits; the cartoon sits directly below the illustration with its own reactions',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(ROUTE);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const cartoon=page.locator('#satire-cartoon');await expect(cartoon).toBeVisible();
 const position=selector=>page.locator(selector).evaluate(e=>e.getBoundingClientRect().top+scrollY);
 expect(await position('#editorial-illustration-1')).toBeLessThan(await position('#satire-cartoon'));
 expect(await position('#satire-cartoon')).toBeLessThan(await position('#desk-short-title'));
 const stages=page.locator('.desk-art-stage');expect(await stages.count()).toBe(2);
 await expect(stages.nth(1)).toHaveClass(/desk-satire-stage/);
 const scopes=await page.locator('.desk-panel-reactions').evaluateAll(ns=>ns.map(n=>n.getAttribute('data-desk-reactions')));
 expect(scopes).toHaveLength(2);expect(scopes[0].endsWith('/panel/editorial-illustration-1')).toBe(true);expect(scopes[1].endsWith('/panel/satire-cartoon')).toBe(true);
 await expect(stages.nth(1).locator('.desk-panel-react')).toHaveCount(8);
 await expect(page.getByRole('heading',{name:'News Brief',exact:true})).toBeVisible();
 expect(await page.locator('.desk-news-brief li').count()).toBe(await page.locator('.desk-facts>li').count());
 await expect(page.getByRole('heading',{name:'The Desk’s Take',exact:true})).toBeVisible();
 await expect(page.locator('#positions + #sources').getByRole('heading',{name:'Where This Came From',exact:true})).toBeVisible();
 await expect(page.locator('.desk-art-feedback').first()).toBeVisible();
});

test('expanded story overview leads artwork and illustration labels stay fully visible',async({page})=>{
 for(const width of [1366,1024,390,320]){
  await page.setViewportSize({width,height:844});await page.goto(ROUTE);
  const overview=page.locator('.desk-story-overview');await expect(overview.getByRole('heading',{name:'Story Overview'})).toBeVisible();
  expect((await overview.locator('.desk-overview-text').textContent()).length).toBeGreaterThan(100);
  const y=selector=>page.locator(selector).first().evaluate(n=>n.getBoundingClientRect().top+scrollY);
  expect(await y('.desk-story-overview')).toBeLessThan(await y('#editorial-illustration-1'));
  const labels=page.locator('.desk-art-stage').first().locator('.desk-panel-react .desk-react-k');expect(await labels.allTextContents()).toEqual(['Like','Fire','Laugh','Mind-blown','Hmm','Yikes','Watching','Nailed it']);
  expect(await labels.evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1&&getComputedStyle(n).textOverflow!=='ellipsis'))).toBe(true);
 }
});

for (const mode of ['already-open-before-module', 'open-after-initialization']) {
 test(`image comments honor explicit open intent (${mode})`,async({page})=>{
  await page.setViewportSize({width:1366,height:900});
  const gets=[];let release,requested;
  const gate=new Promise(r=>release=r),held=new Promise(r=>requested=r);
  await page.route(/\/assets\/desk-comments(?:\.shell-[a-f0-9]+)?\.js$/,async route=>{
   requested();await gate;await route.continue();
  });
  await page.route('**/v/desk-comments?*',async route=>{
   const slug=new URL(route.request().url()).searchParams.get('slug');gets.push(slug);
   await route.fulfill({json:{ok:true,slug,count:0,comments:[]}});
  });
  // No POST is issued by these tests. Unexpected writes fail rather than reaching a backend.
  await page.route('**/v/desk-comments',route=>route.abort());
  try{
   await page.goto(ROUTE);await held;
   const image=page.locator('[data-comment-target="editorial-illustration-1"]');
   const cartoon=page.locator('[data-comment-target="satire-cartoon"]');
   const slug=await image.getAttribute('data-slug'),other=await cartoon.getAttribute('data-slug');
   expect(slug).not.toBe(other);expect(gets).not.toContain(slug);expect(gets).not.toContain(other);
   if(mode==='already-open-before-module')await page.getByText('Comment on the illustration',{exact:true}).click();
   release();await page.waitForFunction(()=>window.VSAfterPaint?.done===true);
   if(mode==='open-after-initialization')await page.getByText('Comment on the illustration',{exact:true}).click();
   await expect(image.locator('textarea')).toBeVisible();
   expect(gets.filter(s=>s===slug)).toHaveLength(1);expect(gets).not.toContain(other);
   await page.getByText('Comment on the illustration',{exact:true}).click();
   await expect(image.locator('textarea')).toBeHidden();
   await page.getByText('Comment on the illustration',{exact:true}).click();
   await expect(image.locator('textarea')).toBeVisible();
   expect(gets.filter(s=>s===slug)).toHaveLength(1);expect(gets).not.toContain(other);
   await page.getByText('Comment on the cartoon',{exact:true}).click();
   await expect(cartoon.locator('textarea')).toBeVisible();
   expect(gets.filter(s=>s===other)).toHaveLength(1);
   expect(await cartoon.getAttribute('data-slug')).toBe(other);
   expect(await image.getAttribute('data-slug')).toBe(slug);
  }finally{release();}
 });
}
