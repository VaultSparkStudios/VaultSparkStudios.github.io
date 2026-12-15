import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {spawnSync} from '../scripts/lib/safe-spawn.mjs';
import vm from 'node:vm';
import { deriveStoryStats } from '../scripts/lib/news-stats.mjs';
import { personaById } from '../scripts/lib/news-desk.mjs';
import { escapeNewsHtml } from '../scripts/lib/news-html.mjs';
const ROOT=process.cwd(),source=fs.readFileSync(path.join(ROOT,'scripts/generate-news-pages.mjs'),'utf8');
const base=path.join(ROOT,'.cache/news-footer-tests');fs.mkdirSync(base,{recursive:true});const tmp=fs.mkdtempSync(path.join(base,'run-'));
function fixture(name){const root=path.join(tmp,name);for(const file of ['devlog/index.html','pathways/index.html','assets/shell-manifest.json']){const to=path.join(root,file);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(ROOT,file),to);}fs.mkdirSync(path.join(root,'scripts'),{recursive:true});
 // The writer checks existence only. Mirror published filenames without copying image bytes.
 for(const dir of ['desk-personas','og/news']){
  const target=path.join(root,'assets',dir);
  fs.mkdirSync(target,{recursive:true});
  for(const file of fs.readdirSync(path.join(ROOT,'assets',dir),{withFileTypes:true})){
   if(file.isFile())fs.writeFileSync(path.join(target,file.name),'');
  }
 }
 fs.copyFileSync(path.join(ROOT,'assets/vaultspark-icon-nav.webp'),path.join(root,'assets/vaultspark-icon-nav.webp'));
 const actual=source.replace(/(from\s+|import\()(['"])(\.{1,2}\/[^'"]+)\2/g,(_,prefix,q,rel)=>prefix+q+pathToFileURL(path.resolve(ROOT,'scripts',rel)).href+q);fs.writeFileSync(path.join(root,'scripts/generate-news-pages.mjs'),actual);return root;}
test.after(()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3}));
const run=(root,flag)=>spawnSync(process.execPath,[path.join(root,'scripts/generate-news-pages.mjs'),flag],{encoding:'utf8',windowsHide:true,timeout:30000});
function pages(root){const result={};function visit(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())visit(p);else if(p.endsWith('.html'))result[path.relative(root,p)]=fs.readFileSync(p,'utf8');}}visit(path.join(root,'news'));return result;}
test('actual News writer applies then checks without rewriting any generated page',()=>{const root=fixture('stable');assert.equal(run(root,'--apply').status,0);const before=pages(root);assert.ok(Object.keys(before).length>5);assert.equal(run(root,'--check').status,0);assert.equal(run(root,'--apply').status,0);assert.deepEqual(pages(root),before);});
test('Devlog extracted honeypot class changes cannot leak into News outputs',()=>{const root=fixture('extracted');assert.equal(run(root,'--apply').status,0);const before=pages(root),f=path.join(root,'devlog/index.html'),s=fs.readFileSync(f,'utf8');assert.match(s,/footer-dispatch-bot vsx-/);fs.writeFileSync(f,s.replace(/footer-dispatch-bot vsx-[a-f0-9]+/,'footer-dispatch-bot vsx-deadbeef00'));assert.equal(run(root,'--check').status,0);assert.equal(run(root,'--apply').status,0);assert.deepEqual(pages(root),before);});
test('canonical raw footer content changes still fail drift check and propagate honestly',()=>{const root=fixture('raw');assert.equal(run(root,'--apply').status,0);const f=path.join(root,'pathways/index.html'),s=fs.readFileSync(f,'utf8');assert.ok(s.includes('Join the dispatch'));fs.writeFileSync(f,s.replace('Join the dispatch','Fixture dispatch label'));assert.equal(run(root,'--check').status,1);assert.equal(run(root,'--apply').status,0);for(const html of Object.values(pages(root)))assert.ok(html.includes('Fixture dispatch label'));assert.equal(run(root,'--check').status,0);});
test('absent canonical footer refuses before any generated page mutation',()=>{const root=fixture('invalid');assert.equal(run(root,'--apply').status,0);const before=pages(root);fs.writeFileSync(path.join(root,'pathways/index.html'),'<main>no footer</main>');const result=run(root,'--apply');assert.equal(result.status,1);assert.match(result.stderr,/hub footer harvest failed/);assert.deepEqual(pages(root),before);});

test('actual story metrics distinguish pending captions from drawn panels without changing counts',()=>{
 const functionSource=name=>{const start=source.indexOf(`function ${name}(`);assert.ok(start>=0);const end=source.indexOf('\n}\n',start);assert.ok(end>start);return source.slice(start,end+3);};
 const renderer=['isFallbackArt','statChip','pulseBar'].map(functionSource).join('\n')+'\npulseBar(story, {}, 0, stats);';
 const baseStory={slug:'metric-fixture',memeLine:{text:'A sourced editorial caption.',personaId:'mara'},body:[],facts:[],stances:[],predictions:[]};
 for(const [name,inspection,pending]of[
  ['explicit procedural fallback',{kind:'procedural-fallback',entropy:7},true],
  ['legacy near-flat fallback',{entropy:2},true],
  ['reviewed source illustration',{kind:'source-illustration',entropy:7},false],
  ['legacy drawn artwork',{entropy:7},false],
 ]){
  const story={...baseStory,visual:{pixelInspection:inspection}},stats=deriveStoryStats(story);
  const html=vm.runInNewContext(renderer,{story,stats,personaById,escapeHtml:escapeNewsHtml,STORY_FORMATS:[],EDITIONS:[],heatBand:()=>'',stanceAxis:()=>''});
  assert.equal(stats.panels,1,name);
  if(pending){assert.match(html,/>1<\/span><span class="desk-stat-k">panel caption<\/span><span class="desk-stat-d">illustration pending<\/span>/,name);assert.doesNotMatch(html,/panels? drawn/,name);}
  else{assert.match(html,/>1<\/span><span class="desk-stat-k">panel drawn<\/span><span class="desk-stat-d">by MARA<\/span>/,name);assert.doesNotMatch(html,/illustration pending/,name);}
 }
});
