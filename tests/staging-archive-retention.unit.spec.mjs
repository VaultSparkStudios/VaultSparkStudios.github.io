import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {finishLocalStagingArchive} from '../scripts/lib/staging-archive-retention.mjs';
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'website-retained-archive-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const dir=path.join(root,'.cache','staging-tmp');fs.mkdirSync(dir,{recursive:true});const listPath=path.join(dir,'vaultspark-staging-20261208153000.files'),archivePath=path.join(dir,'vaultspark-staging-20261208153000.tgz');fs.writeFileSync(listPath,Buffer.from('exact\0members'));fs.writeFileSync(archivePath,Buffer.from('verified archive bytes'));return{root,listPath,archivePath};}
test('explicit retention keeps both exact verified archive and member list bytes',t=>{const v=fixture(t),before=fs.readFileSync(v.archivePath);const r=finishLocalStagingArchive({...v,retain:true});assert.equal(r.retained,true);assert.deepEqual(fs.readFileSync(v.archivePath),before);assert.equal(fs.readFileSync(v.listPath).toString(),'exact\0members');});
test('default cleanup removes only the fixed archive and manifest',t=>{const v=fixture(t);assert.deepEqual(finishLocalStagingArchive(v),{retained:false});assert.equal(fs.existsSync(v.archivePath),false);assert.equal(fs.existsSync(v.listPath),false);});
test('foreign paths refuse before either owned file is removed',t=>{const v=fixture(t),foreign=path.join(v.root,'foreign.tgz');fs.writeFileSync(foreign,'keep');assert.throws(()=>finishLocalStagingArchive({...v,archivePath:foreign}),/namespace/);assert.equal(fs.existsSync(v.listPath),true);assert.equal(fs.readFileSync(foreign).toString(),'keep');});
