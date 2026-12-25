import fs from 'node:fs';
import {createHash} from 'node:crypto';

export const GAMES_RASTERS=Object.freeze({
  'iphone-13/light':Object.freeze({primary:'games-iphone-13-light.png',primarySha256:'66706e9c3b82699610c0b56723b8935f53c522d36fb3449b4c27c9172f96a2bd',alternate:'games-iphone-13-light-reviewed-raster.png',alternateSha256:'152d0b9e441a310cb71606c5d37e3e970d8db0e6ff106062e4b65bb026aec7e1'}),
  'pixel-5/light':Object.freeze({primary:'games-pixel-5-light.png',primarySha256:'552ef7c6589ffb91bed48f2706d3819d1002ea16c4a7ad6bc4b66a038f639ce1',alternate:'games-pixel-5-light-reviewed-raster.png',alternateSha256:'ec7f48ed3dc433a0934f434bddb68fd1f145e92125f23a9d93b61d332280a411'}),
  'pixel-5/dark':Object.freeze({primary:'games-pixel-5-dark.png',primarySha256:'d0b275ef5cc826d6bd2e69282c12077f23486235b03a78f6b2af2859070b5e85',alternate:'games-pixel-5-dark-reviewed-raster.png',alternateSha256:'df663d75332b39c67126aa7e98fda94015fccae7a481581faaaa9ef4088ebc87'}),
});

export function knownGamesRasterScope(identity,project,platform){
  return platform==='linux' && project?.use?.browserName==='chromium' && identity?.surface==='games'
    && Object.hasOwn(GAMES_RASTERS,`${identity?.viewport}/${identity?.theme}`);
}

// Exact artifacts16061199996 (light) and16066471026 (Pixel5 dark) originals were visually reviewed.
// S429: references replaced after the phone consent sheet was shortened. Originals came from hosted run 50194908024
// (first attempt and retry) and were visually reviewed.
// S436: iPhone 13 light replaced for the 0 / 8 / 1 counts. Primary is the hosted render from run 51533003040,
// alternate the local Linux container render; they differ by a one-pixel shift of the intro text. Both reviewed.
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
