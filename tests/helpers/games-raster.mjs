import fs from 'node:fs';
import {createHash} from 'node:crypto';

export const GAMES_RASTERS=Object.freeze({
  'iphone-13/light':Object.freeze({primary:'games-iphone-13-light.png',primarySha256:'d0f2d28e2185c34394c1ff48fef353bd3bd7fded7e3a0166faf6c2858c80356b',alternate:'games-iphone-13-light-reviewed-raster.png',alternateSha256:'d0f2d28e2185c34394c1ff48fef353bd3bd7fded7e3a0166faf6c2858c80356b'}),
  'pixel-5/light':Object.freeze({primary:'games-pixel-5-light.png',primarySha256:'d00897ab7218d802954bfa5edc866c10c57ed5ecbace53e3343ded02d7c9edbd',alternate:'games-pixel-5-light-reviewed-raster.png',alternateSha256:'bdc8317ac52b13fe990d74fee3c73ccc37982b99df707d9c8fb9ba585dba517f'}),
  'pixel-5/dark':Object.freeze({primary:'games-pixel-5-dark.png',primarySha256:'0ce597e1f042ae456c8c3d3b8012f5743bd6da3d98e58b8131cb404942df4afd',alternate:'games-pixel-5-dark-reviewed-raster.png',alternateSha256:'b4058126d59d7b39017873413f9e8220361d846d4a56d1120e7746722db01c23'}),
});

export function knownGamesRasterScope(identity,project,platform){
  return platform==='linux' && project?.use?.browserName==='chromium' && identity?.surface==='games'
    && Object.hasOwn(GAMES_RASTERS,`${identity?.viewport}/${identity?.theme}`);
}

// Reviewed Linux captures of the responsive header. Each primary and its
// second capture came from separate native runs against the same source.
// The matcher still checks both file hashes before and after comparison.
export async function expectReviewedGamesRaster({identity,testInfo,match,platform=process.platform}){
  const primaryOptions={fullPage:false,maxDiffPixelRatio:0.015,animations:'disabled'};
  if(!knownGamesRasterScope(identity,testInfo.project,platform))return match(`${identity.surface}-${identity.viewport}-${identity.theme}.png`,primaryOptions);
  if(!['none','default'].includes(testInfo.config.updateSnapshots))throw Error('Reviewed Games raster requires updateSnapshots none or default');
  const fixture=GAMES_RASTERS[`${identity.viewport}/${identity.theme}`];
  const verify=()=>{
    for(const [name,expected] of [[fixture.primary,fixture.primarySha256],[fixture.alternate,fixture.alternateSha256]]){
      const bytes=fs.readFileSync(testInfo.snapshotPath(name,{kind:'screenshot'}));
      if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Reviewed Games raster fixture drift: '+name);
    }
  };
  verify();
  try{await match(fixture.primary,primaryOptions);verify();return {matched:'primary'};}
  catch(error){
    if(error?.matcherResult?.name!=='toHaveScreenshot')throw error;
    verify();
    await match(fixture.alternate,{fullPage:false,maxDiffPixels:0,maxDiffPixelRatio:0,threshold:0.2,animations:'disabled'});
    verify();
    await testInfo.attach('reviewed-games-raster-choice',{body:Buffer.from(JSON.stringify({scope:`games/${identity.viewport}/${identity.theme}/linux/chromium only`,primaryMatcherFailed:true,alternateNativeZeroPerceptualPixels:true,perceptualThreshold:0.2,...fixture})),contentType:'application/json'});
    return {matched:'reviewed-alternate'};
  }
}
