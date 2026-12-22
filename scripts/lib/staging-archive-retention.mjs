import fs from 'node:fs';
import path from 'node:path';
export function finishLocalStagingArchive({root,listPath,archivePath,retain=false}){
 const parent=path.resolve(root,'.cache','staging-tmp');
 const files=[listPath,archivePath].map(p=>path.resolve(p));
 for(const [i,file]of files.entries()){
  if(path.dirname(file)!==parent||!new RegExp('^vaultspark-staging-\\d{14}\\.'+(i===0?'files':'tgz')+'$').test(path.basename(file)))throw Error('staging archive cleanup outside fixed namespace');
  const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)throw Error('staging archive cleanup requires owned regular files');
 }
 if(retain)return {retained:true,listPath:path.relative(root,files[0]).replaceAll('\\','/'),archivePath:path.relative(root,files[1]).replaceAll('\\','/')};
 for(const file of files)fs.rmSync(file);return {retained:false};
}
// A verified standalone deploy no longer needs its prepared copy: staging holds the
// installed root and its rollback. Only `.cache/staging-tmp/isolated-data-XXXXXX`
// directories are accepted, so a wrong path can never widen the removal.
export function removePreparedCopy({root,directory}){
 const parent=path.resolve(root,'.cache','staging-tmp'),dir=path.resolve(directory);
 if(path.dirname(dir)!==parent||!/^isolated-data-[A-Za-z0-9]{6}$/.test(path.basename(dir)))throw Error('prepared copy cleanup outside fixed namespace');
 const st=fs.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink())throw Error('prepared copy cleanup requires an owned directory');
 fs.rmSync(dir,{recursive:true,maxRetries:3});return {removed:path.relative(root,dir).replaceAll('\\','/')};
}
