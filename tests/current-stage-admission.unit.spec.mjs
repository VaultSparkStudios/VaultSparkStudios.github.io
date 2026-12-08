import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {validatePublisherPolicy} from '../scripts/lib/isolated-staging-contract.mjs';
import {validateCurrentAdmissionShape,validateCurrentProtectedDescriptorShape,verifyCurrentProducerSource} from '../scripts/lib/current-stage-admission.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
test('historical policy remains valid and unresolved new admission cannot become its fallback',()=>{
 const old=JSON.parse(fs.readFileSync(new URL('../config/isolated-staging-admission.json',import.meta.url)));
 delete old.currentStage;assert.equal(validatePublisherPolicy(old),old);
 assert.throws(()=>validatePublisherPolicy({...old,currentStage:{schemaVersion:1,scope:'s419-current-stage-admission-v1'}}),/admission-fields/);
 assert.throws(()=>validateCurrentAdmissionShape({schemaVersion:1,scope:'other',nativeProducer:null,protectedObserver:null}),/admission-scope/);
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
