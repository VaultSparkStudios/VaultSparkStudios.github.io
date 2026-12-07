import test from 'node:test';
import assert from 'node:assert/strict';
import {selectDraftableTopic,fetchSource,MAX_SOURCE_CALLS,MAX_TOPIC_ATTEMPTS,draftFactCandidates} from '../scripts/news-draft-edition.mjs';

const facts=[{text:'The laboratory announced that researchers can evaluate the published model checkpoint.',score:5},{text:'The accompanying report documents the evaluation methods and their stated limitations.',score:5}];
const topic=(i,n=1)=>({slug:`topic-${i}`,title:`Distinct topic ${i}`,sources:Array.from({length:n},(_,j)=>({url:`https://outlet${i}.test/source${j}`}))});
const result=(url,rich=false)=>({url,ok:true,chars:2000,facts:rich?facts:facts.slice(0,1)});

test('four thin single-source topics do not starve a viable fifth; rank and copied evidence remain unchanged',async()=>{
  const calls=[];
  const selected=await selectDraftableTopic(Array.from({length:6},(_,i)=>topic(i)),{fetcher:async url=>{calls.push(url);return result(url,url.includes('outlet4.'));}});
  assert.equal(selected.topic.slug,'topic-4');assert.equal(calls.length,5);assert.equal(selected.budget.sourceCalls,5);
  assert.equal(selected.attempts.length,4);assert.equal(selected.exhausted,false);
  assert.deepEqual(draftFactCandidates(selected.sources).map(f=>f.text),facts.map(f=>f.text));
});

test('actual source calls stop at sixteen even if more thin topics remain',async()=>{
  let calls=0;
  const selected=await selectDraftableTopic(Array.from({length:30},(_,i)=>topic(i)),{fetcher:async url=>{calls++;return result(url);}});
  assert.equal(calls,MAX_SOURCE_CALLS);assert.equal(selected.budget.sourceCalls,calls);
  assert.equal(selected.exhaustion,'source-calls');assert.equal(selected.topic,null);
});

test('each topic uses at most four distinct eligible URLs and partial remaining call budget is respected',async()=>{
  const calls=[];const first=topic(0,7);first.sources.splice(1,0,first.sources[0],{url:'https://news.google.com/rss/articles/X'});
  const selected=await selectDraftableTopic([first,topic(1,4),topic(2)],{maxSourceCalls:5,fetcher:async url=>{calls.push(url);return result(url);}});
  assert.deepEqual(calls,[...Array.from({length:4},(_,i)=>`https://outlet0.test/source${i}`),'https://outlet1.test/source0']);
  assert.equal(selected.exhaustion,'source-calls');assert.equal(selected.budget.sourceCalls,5);
});

test('global deadline cancels in-flight requests and starts no later topic, even when a fetcher does not settle',async()=>{
  const signals=[];let calls=0;
  const selected=await selectDraftableTopic([topic(0,4),topic(1)],{timeoutMs:25,fetcher:(_url,options)=>{calls++;signals.push(options.signal);assert.ok(options.timeoutMs>0&&options.timeoutMs<=25);return new Promise(()=>{});}});
  assert.equal(calls,4);assert.ok(signals.every(signal=>signal.aborted));
  assert.equal(selected.exhaustion,'time');assert.equal(selected.topic,null);assert.equal(selected.budget.sourceCalls,4);
});

test('remaining deadline is checked before each fetcher invocation and late results cannot become a selection',async()=>{
  let clock=0,calls=0;
  const selected=await selectDraftableTopic([topic(0,4),topic(1)],{timeoutMs:50,now:()=>clock,fetcher:async url=>{calls++;clock=51;return result(url,true);}});
  assert.equal(calls,1);assert.equal(selected.budget.sourceCalls,1);assert.equal(selected.exhaustion,'time');assert.equal(selected.topic,null);
});

test('known-published and dead-host skips spend no source calls; lookahead remains bounded',async()=>{
  const old=topic('published');const history=new Map([[old.slug,{date:'2026-10-01',headline:'Already recorded',sourceUrls:new Set(old.sources.map(s=>s.url))}]]);
  let calls=0;
  const blocked=Array.from({length:30},(_,i)=>({slug:`blocked-${i}`,sources:[{url:`https://dead.test/${i}`}]}));
  const selected=await selectDraftableTopic([old,...blocked,topic('live')],{slugHistory:history,fetcher:async url=>{calls++;return {url,ok:false,reason:'HTTP 403',facts:[]};}});
  assert.equal(calls,1);assert.equal(selected.budget.sourceCalls,1);assert.equal(selected.exhaustion,'lookahead');assert.equal(selected.budget.inspected,MAX_TOPIC_ATTEMPTS);
});

test('explicit topic attempt overrides remain bounded, with distinct exhaustion diagnostics',async()=>{
  let calls=0;
  const selected=await selectDraftableTopic([topic(0),topic(1)],{max:1,fetcher:async url=>{calls++;return result(url);}});
  assert.equal(calls,1);assert.equal(selected.exhaustion,'topic-limit');
  for(const options of [{max:25},{maxSourceCalls:17},{maxSources:5},{timeoutMs:60001},{max:0}])await assert.rejects(selectDraftableTopic([topic(0)],options),/invalid sourcing/);
});

test('real source fetch receives caller cancellation and stops its body read',async()=>{
  const controller=new AbortController();let observed;
  const pending=fetchSource('https://publisher.test/story',{signal:controller.signal,timeoutMs:50,fetchImpl:(_url,options)=>{observed=options.signal;return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError')),{once:true}));}});
  controller.abort();const source=await pending;
  assert.equal(observed.aborted,true);assert.equal(source.ok,false);assert.equal(source.reason,'AbortError');
});
