import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {stripTypeScriptTypes} from 'node:module';
import * as grounding from '../supabase/functions/_shared/vaultGrounding.ts';
import {buildSearchCacheKey} from '../supabase/functions/_shared/ignisCache.ts';
const source=fs.readFileSync('supabase/functions/semantic-search/index.ts','utf8').replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];\s*/gm,'');
for(const localCorpus of [false,true])for(const state of ['retrieved','unmatched','cached','limited',...(localCorpus?['local-missing']:[])])test(`public search ${state} with ${localCorpus?'local':'HTTP'} corpus uses no paid inference or model credential`,async()=>{
 let handler;const calls=[],usage=[],reads=[];
 const cached={answer:'Published studio fact [1]',citations:[{n:1,title:'Studio',url:'https://vaultsparkstudios.com/studio/'}],noAnswer:false,suggestions:[],model:'historical-model',corpusVersion:'fixture'};
 const query=table=>{const q={};for(const key of ['select','eq','gt'])q[key]=()=>q;q.maybeSingle=async()=>({data:state==='cached'&&table==='semantic_search_cache'?{payload:cached}:null,error:null});q.insert=async row=>{usage.push(row);return {error:null};};q.upsert=async()=>({error:null});return q;};
 const context={...grounding,buildSearchCacheKey,Response,Request,Headers,AbortSignal,console,
  createClient:()=>({from:query}),verifiedAiUser:async()=>null,
  enforceAiRequestLimit:async()=>state==='limited'?new Response('{"error":"rate_limited"}',{status:429}):null,
  Deno:{env:{get:key=>key==='SUPABASE_URL'?'https://fixture.supabase.test':key==='SUPABASE_SERVICE_ROLE_KEY'?'fixture-only':key==='SEMANTIC_SEARCH_CORPUS_SOURCE'&&localCorpus?'local':undefined},readTextFile:async file=>{assert.ok(['/public-corpus/api/public-intelligence.json','/public-corpus/.well-known/llms-full.txt','/public-corpus/api/news-desk-feed.json'].includes(file));reads.push(file);if(state==='local-missing')throw Error('Missing local snapshot');return fs.readFileSync('.'+file.slice('/public-corpus'.length),'utf8');},serve:fn=>{handler=fn;}},
  fetch:async(url,options)=>{calls.push({url:String(url),method:options?.method||'GET'});const u=new URL(url);assert.equal(u.origin,'https://vaultsparkstudios.com','only the public corpus may be fetched');const file='.'+u.pathname;return fs.existsSync(file)?new Response(fs.readFileSync(file)):new Response('',{status:404});},
 };
 vm.runInNewContext(stripTypeScriptTypes(source),context);
 const response=await handler(new Request('https://fixture.test/semantic-search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:state==='unmatched'?'zzzzxqplmn':'VaultSpark Studios'})}));
 const body=await response.json();
 assert.equal(response.status,state==='limited'?429:state==='local-missing'?503:200);
 if(localCorpus)assert.equal(calls.length,0,'read-only mounted corpus never falls back to HTTP');
 if(localCorpus&&state!=='limited')assert.equal(reads.length,3);
 assert.equal(calls.some(c=>c.method!=='GET'||/anthropic|openai/.test(c.url)),false);
 if(state==='retrieved'){assert.equal(body.noAnswer,false);assert.equal(body.model,null);assert.match(body.answer,/^From /);assert.ok(body.citations.length>0);for(const c of body.citations)assert.equal(new URL(c.url).origin,'https://vaultsparkstudios.com');}
 if(state==='unmatched'){assert.equal(body.noAnswer,true);assert.equal(body.model,null);assert.ok(body.suggestions.length>0);}
 if(state==='cached'){assert.equal(body.cached,true);assert.equal(body.answer,cached.answer);}
 if(state==='limited')assert.equal(calls.length,0);
 for(const row of usage)assert.equal(row.usd_estimate,0);
});
