import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from '../scripts/lib/safe-spawn.mjs';
import {serviceRoleKey,expectedInvestorAllow} from '../scripts/verify-provider-journey.mjs';
import {WEBSITE_PROJECT_REF,WEBSITE_SUPABASE_URL} from '../scripts/lib/website-supabase-probe-credential.mjs';

const legacy = ref => 'fixture.'+Buffer.from(JSON.stringify({ref,role:'service_role'})).toString('base64url')+'.fixture';
const OWN='sb_secret_fixture_website_owned',FOREIGN=legacy('unrelated-project-fixture');
const getter = values => async name => values[name] ?? null;
const json = (value,status=200) => new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const wrongShared = {SUPABASE_URL:'https://unrelated-project-fixture.supabase.co',SUPABASE_SERVICE_ROLE_KEY:FOREIGN};

test('import is inert even when caller argv includes a live flag',()=>{
  const result=spawnSync(process.execPath,['--input-type=module','-e',"process.argv.push('--live'); await import('./scripts/verify-provider-journey.mjs');"],
    {cwd:process.cwd(),encoding:'utf8',windowsHide:true,timeout:10000});
  assert.equal(result.status,0);assert.equal(result.stdout,'');assert.equal(result.stderr,'');
});
test('known foreign generic credential never reaches owned REST',async()=>{
  let calls=0;const truth=await expectedInvestorAllow('fixture-actor',{getSecret:getter(wrongShared),fetchImpl:async()=>{calls++;throw Error('must not fetch');}});
  assert.deepEqual(truth,{expectedAllow:null,source:'service-role-unavailable'});assert.equal(calls,0);
});
test('correct owning namespace is selected, preserving the existing REST query and headers',async()=>{
  const calls=[];const truth=await expectedInvestorAllow('fixture actor',{getSecret:getter({...wrongShared,WEBSITE_SUPABASE_URL,WEBSITE_SUPABASE_SERVICE_ROLE_KEY:OWN}),
    fetchImpl:async(url,options)=>{calls.push({url,options});return json([{id:'fixture-row'}]);}});
  assert.deepEqual(truth,{expectedAllow:true,source:'service-role'});assert.equal(calls.length,1);
  assert.equal(calls[0].url,WEBSITE_SUPABASE_URL+'/rest/v1/investor_requests?select=id&user_id=eq.fixture%20actor&status=eq.approved&limit=1');
  assert.equal(calls[0].options.headers.apikey,OWN);assert.equal(calls[0].options.headers.Authorization,'Bearer '+OWN);
});
test('fixed-project management fallback never sends the foreign key to owned REST',async()=>{
  const calls=[];const truth=await expectedInvestorAllow('fixture-actor',{getSecret:getter({...wrongShared,SUPABASE_ACCESS_TOKEN:'fixture-management-authority'}),
    fetchImpl:async(url,options)=>{calls.push({url,options});
      if(calls.length===1){assert.equal(url,`https://api.supabase.com/v1/projects/${WEBSITE_PROJECT_REF}/api-keys?reveal=true`);assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');return json([{type:'secret',api_key:OWN}]);}
      assert.equal(options.headers.apikey,OWN);assert.notEqual(options.headers.apikey,FOREIGN);assert(url.startsWith(WEBSITE_SUPABASE_URL+'/rest/v1/'));return json([]);}});
  assert.deepEqual(truth,{expectedAllow:false,source:'service-role'});assert.equal(calls.length,2);
});
for(const [name,own] of [
  ['explicit wrong origin',{WEBSITE_SUPABASE_URL:'https://website-data.staging.vaultsparkstudios.com',WEBSITE_SUPABASE_SERVICE_ROLE_KEY:OWN}],
  ['explicit foreign legacy key',{WEBSITE_SUPABASE_URL,WEBSITE_SUPABASE_SERVICE_ROLE_KEY:FOREIGN}],
  ['partial explicit namespace',{WEBSITE_SUPABASE_URL}],
])test(`${name} fails closed without generic or management fallback`,async()=>{
  let calls=0;assert.equal(await serviceRoleKey({getSecret:getter({...wrongShared,...own,SUPABASE_ACCESS_TOKEN:'fixture-management-authority'}),
    fetchImpl:async()=>{calls++;throw Error('must not fetch');}}),null);assert.equal(calls,0);
});
test('matching legacy generic pair remains supported',async()=>{
  const own=legacy(WEBSITE_PROJECT_REF);let calls=0;
  assert.equal(await serviceRoleKey({getSecret:getter({SUPABASE_URL:WEBSITE_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY:own}),fetchImpl:async()=>{calls++;throw Error('no management needed');}}),own);assert.equal(calls,0);
});
test('no authority remains unknown rather than denied or accepted',async()=>{
  let calls=0;assert.deepEqual(await expectedInvestorAllow('fixture-actor',{getSecret:getter({}),fetchImpl:async()=>{calls++;throw Error('must not fetch');}}),
    {expectedAllow:null,source:'service-role-unavailable'});assert.equal(calls,0);
});
test('unavailable management authority cannot trigger a REST truth read',async()=>{
  let calls=0;const truth=await expectedInvestorAllow('fixture-actor',{getSecret:getter({...wrongShared,SUPABASE_ACCESS_TOKEN:'fixture-management-authority'}),
    fetchImpl:async()=>{calls++;return json({},403);}});
  assert.deepEqual(truth,{expectedAllow:null,source:'service-role-unavailable'});assert.equal(calls,1);
});
test('management response with only a foreign legacy key remains unknown',async()=>{
  let calls=0;const truth=await expectedInvestorAllow('fixture-actor',{getSecret:getter({...wrongShared,SUPABASE_ACCESS_TOKEN:'fixture-management-authority'}),
    fetchImpl:async()=>{calls++;return json([{type:'service_role',api_key:FOREIGN}]);}});
  assert.deepEqual(truth,{expectedAllow:null,source:'service-role-unavailable'});assert.equal(calls,1);
});
test('owned REST refusal remains unknown, not a successful deny observation',async()=>{
  assert.deepEqual(await expectedInvestorAllow('fixture-actor',{getSecret:getter({WEBSITE_SUPABASE_URL,WEBSITE_SUPABASE_SERVICE_ROLE_KEY:OWN}),fetchImpl:async()=>json({},401)}),
    {expectedAllow:null,source:'truth-read-http-401'});
});
test('gateway failure remains unknown without a truth request',async()=>{
  let calls=0;assert.equal(await serviceRoleKey({getSecret:async()=>{throw Error('fixture unavailable');},fetchImpl:async()=>{calls++;throw Error('must not fetch');}}),null);assert.equal(calls,0);
});


// send-push: execute the actual TypeScript entrypoint with inert provider imports.
import {readFileSync as readPushSource} from 'node:fs';
import vmPush from 'node:vm';
import {transformSync as transformPush} from 'esbuild';
const pushSource = readPushSource(new URL('../supabase/functions/send-push/index.ts', import.meta.url), 'utf8');
const pushCode = transformPush(pushSource, {loader:'ts',format:'cjs',target:'es2022'}).code;
function pushFixture({key='owned-service-fixture',subs=[]}={}) {
  const calls={env:[],client:0,select:0,vapid:0,send:0,remove:0,body:0};
  let handler;
  const webpush={setVapidDetails(){calls.vapid++;},async sendNotification(){calls.send++;throw Error('external delivery forbidden');}};
  const supabase={from(table){assert.equal(table,'push_subscriptions');return {
    async select(columns){assert.equal(columns,'endpoint, keys, user_id');calls.select++;return {data:subs,error:null};},
    delete(){calls.remove++;throw Error('deletion forbidden');}
  };}};
  const modules={
    'npm:web-push@3.6.7':webpush,
    'https://esm.sh/@supabase/supabase-js@2.119.2':{createClient(url,credential){calls.client++;assert.equal(url,'https://stage-fixture.invalid');assert.equal(credential,key);return supabase;}}
  };
  vmPush.runInNewContext(pushCode,{
    exports:{},require(name){assert.ok(Object.hasOwn(modules,name),name);return modules[name];},
    Deno:{env:{get(name){calls.env.push(name);return name==='SUPABASE_SERVICE_ROLE_KEY'?key:name==='SUPABASE_URL'?'https://stage-fixture.invalid':undefined;}},serve(fn){assert.equal(handler,undefined);handler=fn;}},
    Response,console:{error(){throw Error('unexpected handler error');}}
  });
  assert.equal(typeof handler,'function');
  assert.equal(calls.client+calls.vapid+calls.send+calls.select+calls.remove,0,'entrypoint boot is inert');
  const request=(authorization,method='POST')=>({method,headers:new Headers(authorization===null?{}:{authorization}),async json(){calls.body++;return {type:'INSERT',table:'classified_files',record:{title:'Public fixture'}};}});
  return {calls,handler,request};
}
for (const [label,authorization] of [
  ['missing',null],['anonymous','Bearer anonymous-fixture'],['malformed','not-a-bearer'],
  ['decoded role spoof','Bearer fixture.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.fixture'],
  ['wrong case','bearer owned-service-fixture']
]) test(`send-push refuses ${label} before body/client/recipient/VAPID access`,async()=>{
  const {calls,handler,request}=pushFixture();
  assert.equal((await handler(request(authorization))).status,401);
  assert.equal(calls.body+calls.client+calls.select+calls.vapid+calls.send+calls.remove,0);
  assert.deepEqual(calls.env,['SUPABASE_SERVICE_ROLE_KEY']);
});
test('send-push missing configured service key fails closed even with bearer text',async()=>{
  const {calls,handler,request}=pushFixture({key:''});
  assert.equal((await handler(request('Bearer owned-service-fixture'))).status,401);
  assert.equal(calls.body+calls.client+calls.select+calls.vapid+calls.send+calls.remove,0);
});
test('send-push keyless OPTIONS needs no environment/client/VAPID initialization',async()=>{
  const {calls,handler,request}=pushFixture({key:''});
  assert.equal((await handler(request(null,'OPTIONS'))).status,405);
  assert.deepEqual(calls.env,[]);
  assert.equal(calls.body+calls.client+calls.select+calls.vapid+calls.send+calls.remove,0);
});
test('send-push exact owned service bearer reads zero recipients without delivery or VAPID initialization',async()=>{
  const {calls,handler,request}=pushFixture();
  const response=await handler(request('Bearer owned-service-fixture'));
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,sent:0});
  assert.equal(calls.body,1);assert.equal(calls.client,1);assert.equal(calls.select,1);
  assert.equal(calls.vapid+calls.send+calls.remove,0);
  assert.deepEqual(calls.env,['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_URL']);
});

test('send-push browser admin control remains unavailable without permission, subscription, DB or bulk invocation',async()=>{
  const source=readPushSource(new URL('../vault-member/portal-features.js',import.meta.url),'utf8');
  const start=source.indexOf('    async function adminTestPush() {');
  const end=source.indexOf('    // ── Kudos system',start);
  assert.ok(start>=0&&end>start);
  const btn={disabled:false,textContent:''},fb={},feedback=[];
  const forbidden=new Proxy({}, {get(){throw Error('browser provider capability must not be accessed');}});
  const invoke=vmPush.runInNewContext(source.slice(start,end)+';adminTestPush',{
    document:{getElementById(id){assert.ok(['admin-push-test-btn','admin-push-test-fb'].includes(id));return id==='admin-push-test-btn'?btn:fb;}},
    navigator:forbidden,Notification:forbidden,VSSupabase:forbidden,
    showAdminFeedback(...args){feedback.push(args);}
  });
  await invoke();assert.equal(btn.disabled,true);assert.equal(btn.textContent,'Browser test unavailable');
  assert.equal(feedback.length,1);assert.equal(feedback[0][0],fb);assert.equal(feedback[0][2],false);
  assert.match(feedback[0][1],/unavailable/);
  const template=readPushSource(new URL('../vault-member/admin/vault-command.tpl',import.meta.url),'utf8');
  assert.match(template,/id="admin-push-test-btn" disabled>Browser test unavailable<\/button>/);
});
