import fs from 'node:fs';
import {createHash} from 'node:crypto';

export const GAMES_RASTERS=Object.freeze({
  'iphone-13/light':Object.freeze({primary:'games-iphone-13-light.png',primarySha256:'24665df7f20a97f86e18100d6fbe70260af7ab5bd8b0c5f430881ab467ca287e',alternate:'games-iphone-13-light-reviewed-raster.png',alternateSha256:'5643b8709d34f878e45d034b8e445f15e9393c3276a952fa5632c1d529063a09'}),
  'pixel-5/light':Object.freeze({primary:'games-pixel-5-light.png',primarySha256:'06da2f4e35a1f9ac8302a6610a7765add950d860c5b4828ac37855ed563c98b2',alternate:'games-pixel-5-light-reviewed-raster.png',alternateSha256:'fca80c5c4a9e28d90eacc76787a9148afeec4c2093506c1c95f8f09a9ee32fcc'}),
  'pixel-5/dark':Object.freeze({primary:'games-pixel-5-dark.png',primarySha256:'7ee32f50c011ba0e289d0c783c729a7e556a010e7dd5ff63a495461b2a15818c',alternate:'games-pixel-5-dark-reviewed-raster.png',alternateSha256:'7ee32f50c011ba0e289d0c783c729a7e556a010e7dd5ff63a495461b2a15818c'}),
});

export function knownGamesRasterScope(identity,project,platform){
  return platform==='linux' && project?.use?.browserName==='chromium' && identity?.surface==='games'
    && Object.hasOwn(GAMES_RASTERS,`${identity?.viewport}/${identity?.theme}`);
}

// Exact artifacts16061199996 (light) and16066471026 (Pixel5 dark) originals were visually reviewed.
// S429: references replaced after the phone consent sheet was shortened. Originals came from hosted run 50194908024
// (first attempt and retry) and were visually reviewed.
// Copy, wrapping and boxes agree. Raw background pixels vary slightly; threshold
// 0.2 is the EXISTING native perceptual threshold, not a claim of raw RGBA identity.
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
