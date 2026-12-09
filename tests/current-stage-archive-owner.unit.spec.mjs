import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {admitOriginalSnapshotOwner} from '../scripts/lib/staging-archive.mjs';
const bytes=Buffer.from('actual fixed producer source fixture');
const hash=crypto.createHash('sha256').update(bytes).digest('hex');
const current=()=>({schemaVersion:1,session:419,scope:'s419-current-materializer-snapshot-v1',generatedBy:'scripts/lib/current-stage-install-producer.mjs',producerSourceSha256:hash});
const options=()=>({receipt:{lineage:{transformContractSha256:hash}},readLocal:file=>{assert.equal(file,'scripts/lib/current-stage-install-producer.mjs');return bytes;}});
test('historical snapshot ownership remains its original exact pair without new IO',()=>{
 const v={schemaVersion:1,session:418,scope:'s418-current-materializer-snapshot-v1'};
 assert.equal(admitOriginalSnapshotOwner(v,{readLocal:()=>{throw Error('unexpected read');}}),v);
});
test('current snapshot requires current identity and actual fixed producer source bytes',()=>{
 const v=current();assert.equal(admitOriginalSnapshotOwner(v,options()),v);
 const altered=options();altered.readLocal=()=>Buffer.from('modified producer');
 assert.throws(()=>admitOriginalSnapshotOwner(v,altered),/producer-source/);
});
test('mixed historical/current labels and arbitrary producers cannot enter either branch',()=>{
 for(const change of [{session:418},{scope:'s418-current-materializer-snapshot-v1'},{generatedBy:'scripts/other.mjs'},{producerSourceSha256:'f'.repeat(64)},{schemaVersion:2}])
  assert.throws(()=>admitOriginalSnapshotOwner({...current(),...change},options()),/snapshot-owner/);
});
