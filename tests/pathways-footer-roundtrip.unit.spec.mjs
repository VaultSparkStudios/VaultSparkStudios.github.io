import test from 'node:test';
import vm from 'node:vm';
import {speculationWhere,staticSpeculationRules,renderSpeculationBlock,assertCanonicalSpeculationBlock} from '../scripts/lib/speculation-rules.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from '../scripts/lib/safe-spawn.mjs';
const ROOT=process.cwd();
const proposed=fs.readFileSync(new URL('../scripts/generate-pathways.mjs',import.meta.url));
const data=JSON.parse(fs.readFileSync(path.join(ROOT,'data/pathways.json')));
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/shell-manifest.json')));
const files=['scripts/lib/speculation-rules.mjs','data/pathways.json','assets/shell-manifest.json','devlog/index.html','pathways/index.html',...data.pathways.map(p=>`pathways/${p.slug}/index.html`),...['themeToggle','navToggle'].map(k=>manifest.assets[k].path)];
const tempBase=path.join(ROOT,'.cache/pathways-footer-tests');
fs.mkdirSync(tempBase,{recursive:true});
const tmp=fs.mkdtempSync(path.join(tempBase,'run-'));
function fixture(name,source=proposed){const root=path.join(tmp,name);for(const f of files){const to=path.join(root,f);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(ROOT,f),to);}fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/generate-pathways.mjs'),source);return root;}
const run=(root,flag)=>spawnSync(process.execPath,[path.join(root,'scripts/generate-pathways.mjs'),flag],{encoding:'utf8',windowsHide:true});
const pages=root=>data.pathways.map(p=>fs.readFileSync(path.join(root,`pathways/${p.slug}/index.html`),'utf8'));
test('generator agrees with actual postbuild outputs and remains idempotent',()=>{
 const root=fixture('current');const before=pages(root);
 assert.equal(run(root,'--check').status,0);assert.equal(run(root,'--apply').status,0);assert.deepEqual(pages(root),before);assert.equal(run(root,'--check').status,0);
});
test('Devlog-only extracted footer variation cannot rewrite pathway shared footer',()=>{
 const root=fixture('devlog');const f=path.join(root,'devlog/index.html');const s=fs.readFileSync(f,'utf8');assert.ok(s.includes('footer-dispatch-bot vsx-'));
 fs.writeFileSync(f,s.replace(/footer-dispatch-bot vsx-[a-f0-9]+/,'footer-dispatch-bot vsx-deadbeef00'));
 assert.equal(run(root,'--check').status,0);
});
test('real canonical hub footer change fails check, propagates to every page, then stabilizes',()=>{
 const root=fixture('new-footer');const f=path.join(root,'pathways/index.html');const s=fs.readFileSync(f,'utf8');assert.ok(s.includes('Join the dispatch'));
 fs.writeFileSync(f,s.replace('Join the dispatch','Dispatch fixture label'));
 assert.equal(run(root,'--check').status,1);assert.equal(run(root,'--apply').status,0);
 for(const html of pages(root))assert.ok(html.includes('Dispatch fixture label'));
 assert.equal(run(root,'--check').status,0);
});
test('missing hub footer refuses before any generated page changes',()=>{
 const root=fixture('invalid');const before=pages(root);fs.writeFileSync(path.join(root,'pathways/index.html'),'<main>no footer</main>');
 const result=run(root,'--apply');assert.equal(result.status,1);assert.match(result.stderr,/hub footer harvest failed/);assert.deepEqual(pages(root),before);
});


function adaptiveRules(tier){
 const appended=[],source=fs.readFileSync(path.join(ROOT,'assets/adaptive-speculation.js'),'utf8');
 const doc={head:{appendChild:n=>appended.push(n)},querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({dataset:{},textContent:''})};
 vm.runInNewContext(source,{document:doc,window:{location:{hostname:'unit.fixture.test'},HTMLScriptElement:function(){},matchMedia:()=>({matches:false})},navigator:{connection:{effectiveType:tier==='moderate'?'3g':'4g',saveData:tier==='conservative',downlink:10},deviceMemory:8}});
 assert.equal(appended.length,1);return JSON.parse(appended[0].textContent);
}
test('both static actions and every adaptive tier share canonical auth/private exclusions',()=>{
 const expected=speculationWhere(),staticRules=staticSpeculationRules();
 for(const action of ['prefetch','prerender'])assert.deepEqual(staticRules[action][0].where,expected);
 for(const tier of ['eager','moderate','conservative']){const rules=adaptiveRules(tier);for(const rule of [...rules.prefetch,...(rules.prerender||[])])assert.deepEqual(rule.where,expected);if(tier==='conservative')assert.equal(rules.prerender,undefined);}
});
test('unsafe copied rule blocks refuse and all actual static generators use source-owned block',()=>{
 assert.ok(assertCanonicalSpeculationBlock('<head>'+renderSpeculationBlock()+'</head>'));
 for(const html of ['',renderSpeculationBlock()+renderSpeculationBlock(),renderSpeculationBlock().replace('"/login"','"/unrelated"')])assert.throws(()=>assertCanonicalSpeculationBlock(html),/Unsafe or stale/);
 for(const file of ['propagate-nav','generate-pathways','generate-news-pages','generate-evidence-hub']){const source=fs.readFileSync(path.join(ROOT,'scripts/'+file+'.mjs'),'utf8');assert.match(source,/import \{ renderSpeculationBlock \} from '.\/lib\/speculation-rules.mjs'/);assert.match(source,/renderSpeculationBlock\(\)/);}
});
test('schema enrichment preserves canonical safe block and refuses stale wildcard fallback',()=>{
 const source=fs.readFileSync(path.join(ROOT,'scripts/enrich-projects-schema.mjs'),'utf8'),match=source.match(/function insertSchemaAfterBreadcrumb\(html, newBlock\) \{([\s\S]*?)\n\}/);assert.ok(match);
 const insert=new Function('html','newBlock','assertCanonicalSpeculationBlock',match[1]),block=renderSpeculationBlock(),html='<html><head>'+block+'</head><body>actual content</body></html>',result=insert(html,'<script type="application/ld+json">{}</script>',assertCanonicalSpeculationBlock);
 assert.ok(assertCanonicalSpeculationBlock(result));assert.ok(result.indexOf('application/ld+json')<result.indexOf('vs-speculation:start'));assert.ok(result.endsWith('<body>actual content</body></html>'));
 assert.throws(()=>insert(html.replace('"/login"','"/unrelated"'),'<script></script>',assertCanonicalSpeculationBlock),/Unsafe or stale/);
});
