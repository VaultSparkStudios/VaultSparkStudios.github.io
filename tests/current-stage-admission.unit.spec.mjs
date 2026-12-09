import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {validatePublisherPolicy} from '../scripts/lib/isolated-staging-contract.mjs';
import {validateCurrentAdmissionShape,validateCurrentProtectedDescriptorShape,verifyCurrentProducerSource} from '../scripts/lib/current-stage-admission.mjs';
import {validateCurrentPreservationProjection,CURRENT_PRESERVATION_FLAGS,CURRENT_PRESERVATION_SCOPE} from '../scripts/lib/current-stage-admission.mjs';
import {validatePreservationProjection} from '../scripts/lib/isolated-staging-contract.mjs';
import {CONTRACT_FILES,readVerifierSourceClosure,verifierSourceClosure} from '../scripts/lib/isolated-staging-evidence.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
test('current website-owned preservation is explicit and cannot masquerade as historical global guards',()=>{
 const h='a'.repeat(64),p={scope:CURRENT_PRESERVATION_SCOPE,baselineReceiptSha256:h,preservationSourceSha256:h,guardResults:Object.fromEntries(CURRENT_PRESERVATION_FLAGS.map(k=>[k,true])),historicalGlobalConfigurationUnchanged:false,historicalEvidenceBytesPreserved:true,nativeAcceptance:false,publicAuthAcceptance:false,globalWorkloadPreservationClaimed:false,workloadObservations:{beforeAllSha256:h,afterAllSha256:'b'.repeat(64),beforeForeignSha256:h,afterForeignSha256:'b'.repeat(64)}};
 assert.equal(validateCurrentPreservationProjection(p),p);assert.throws(()=>validatePreservationProjection(p));
 for(const mutate of [x=>x.globalWorkloadPreservationClaimed=true,x=>x.guardResults.websiteDependencyWorkloadsPreserved=false,x=>x.guardResults.unrelatedWorkloadsUnchanged=true,x=>delete x.workloadObservations.afterForeignSha256,x=>x.scope='historical']){const x=structuredClone(p);mutate(x);assert.throws(()=>validateCurrentPreservationProjection(x));}
});
test('historical policy remains valid and unresolved new admission cannot become its fallback',()=>{
 const old=JSON.parse(fs.readFileSync(new URL('../config/isolated-staging-admission.json',import.meta.url)));
 delete old.currentStage;assert.equal(validatePublisherPolicy(old),old);
 assert.throws(()=>validatePublisherPolicy({...old,currentStage:{schemaVersion:1,scope:'s419-current-stage-admission-v1'}}),/admission-fields/);
 assert.throws(()=>validateCurrentAdmissionShape({schemaVersion:1,scope:'other',nativeProducer:null,protectedObserver:null}),/admission-scope/);
});

function rawGitFixture(extra=new Map(),mutate=()=>{}){
 const blobs=new Map(CONTRACT_FILES.map(file=>[file,Buffer.from('committed '+file+'\n')]));
 for(const [file,raw]of extra)blobs.set(file,Buffer.from(raw));
 const rows=[...blobs].map(([file,raw])=>({file,raw,oid:crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+raw.length+'\0'),raw])).digest('hex')}));
 const calls=[];
 const runGit=(root,args,options)=>{
  calls.push({args,input:options.input});
  if(args[0]==='ls-tree')return{status:0,stdout:rows.map(r=>'100644 blob '+r.oid+' '+r.raw.length+'\t'+r.file+'\0').join('')};
  assert.deepEqual(args,['cat-file','--batch']);assert.ok(options.maxBuffer<=18*1024*1024);
  const requested=options.input.trimEnd().split('\n');assert.ok(requested.every(oid=>/^[a-f0-9]{40}$/.test(oid)));
  const chunks=requested.map(oid=>{const r=rows.find(r=>r.oid===oid);return Buffer.concat([Buffer.from(oid+' blob '+r.raw.length+'\n'),r.raw,Buffer.from('\n')]);});
  const response={status:0,stdout:Buffer.concat(chunks)};mutate(response,requested,rows);return response;
 };
 return{blobs,rows,calls,runGit};
}

test('raw G closure batches explicit roots and discovers missed imports in committed waves',()=>{
 const first=CONTRACT_FILES[1],f=rawGitFixture(new Map([[first,"import '../../outside/child.mjs';\n"],['outside/child.mjs',"export {value} from './deep.mjs';\n"],['outside/deep.mjs','export const value=1;\n']]));
 const rows=readVerifierSourceClosure('never-read-working-imports','a'.repeat(40),{runGit:f.runGit});
 assert.deepEqual(rows,verifierSourceClosure(file=>f.blobs.get(file)));
 assert.equal(f.calls.filter(c=>c.args[0]==='ls-tree').length,1);
 assert.equal(f.calls.filter(c=>c.args[0]==='cat-file').length,3);
 assert.ok(rows.some(r=>r.file==='outside/deep.mjs'));
});

test('raw closure refuses missing dependencies without falling back to a working file',()=>{
 const f=rawGitFixture(new Map([[CONTRACT_FILES[1],"import '../../unlisted-local.mjs';\n"]]));
 assert.throws(()=>readVerifierSourceClosure('.', 'a'.repeat(40),{runGit:f.runGit}),/git-source-read/);
});

test('OID-bound raw batch refuses reordered identity, tree-size mismatch, truncation and missing blobs',()=>{
 for(const mutate of [
  r=>{r.stdout=Buffer.from(r.stdout.toString().replace(/^[a-f0-9]{40}/,'f'.repeat(40)));},
  r=>{r.stdout=Buffer.from(r.stdout.toString().replace(/blob \d+/, 'blob 99999'));},
  r=>{r.stdout=r.stdout.subarray(0,r.stdout.length-1);},
  (r,requested)=>{r.stdout=Buffer.from(requested.map(oid=>oid+' missing\n').join(''));},
  r=>{r.status=1;},
 ]){const f=rawGitFixture(new Map(),mutate);assert.throws(()=>readVerifierSourceClosure('.','a'.repeat(40),{runGit:f.runGit}));}
});

test('raw closure enforces 16MiB file and 256-file limits before returning an authority digest',()=>{
 const f=rawGitFixture(),runGit=(root,args,options)=>{const r=f.runGit(root,args,options);if(args[0]==='ls-tree')r.stdout=r.stdout.replace(/ blob ([a-f0-9]{40}) \d+\t/,' blob $1 16777217\t');return r;};
 assert.throws(()=>readVerifierSourceClosure('.','a'.repeat(40),{runGit}),/verifier-source-bound/);
 const extras=new Map([[CONTRACT_FILES[1],Array.from({length:257},(_,i)=>"import '../../outside/extra-"+i+".mjs';").join('\n')]]);
 for(let i=0;i<257;i++)extras.set('outside/extra-'+i+'.mjs','export {};');
 const many=rawGitFixture(extras);assert.throws(()=>readVerifierSourceClosure('.','a'.repeat(40),{runGit:many.runGit}),/verifier-closure-bound/);
});

test('raw import path cannot escape the owned tree',()=>{
 const f=rawGitFixture(new Map([[CONTRACT_FILES[1],"import '../../../foreign.mjs';\n"]]));
 assert.throws(()=>readVerifierSourceClosure('.','a'.repeat(40),{runGit:f.runGit}),/verifier-closure-path/);
});
test('new protected path cannot select an arbitrary observer or invent a partial source descriptor',()=>{
 assert.throws(()=>validateCurrentProtectedDescriptorShape({file:'scripts/arbitrary.mjs'}),/protected-fields/);
});
test('actual producer bytes require every relative import in the reviewed closure',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'website-current-closure-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'scripts'),{recursive:true});const a=Buffer.from("import './child.mjs';\n"),b=Buffer.from('export const harmless=1;\n');
 fs.writeFileSync(path.join(root,'scripts/main.mjs'),a);fs.writeFileSync(path.join(root,'scripts/child.mjs'),b);
 const d={file:'scripts/main.mjs',sha256:sha(a),dependencyRows:[{file:'scripts/main.mjs',sha256:sha(a)}]};
 assert.throws(()=>verifyCurrentProducerSource(root,d),/relative-import-not-pinned/);
 d.dependencyRows.push({file:'scripts/child.mjs',sha256:sha(b)});assert.equal(verifyCurrentProducerSource(root,d),d);
 fs.writeFileSync(path.join(root,'scripts/child.mjs'),'changed');assert.throws(()=>verifyCurrentProducerSource(root,d),/producer-source-drift/);
});
