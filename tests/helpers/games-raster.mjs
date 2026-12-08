import fs from 'node:fs';
import {createHash} from 'node:crypto';

export const GAMES_RASTERS=Object.freeze({
  'iphone-13/light':Object.freeze({primary:'games-iphone-13-light.png',primarySha256:'88cb681e877b8472ebab0d985f75389770b580d21eb1360c4f58a8d9241ea554',alternate:'games-iphone-13-light-reviewed-raster.png',alternateSha256:'e70763a000b30144f13d4dd271b5882fcbcbdfebc33b014a3e480bb0201cefbc'}),
  'pixel-5/light':Object.freeze({primary:'games-pixel-5-light.png',primarySha256:'c0b026bfe5f2911f76ca14d7f77800cae338b98656dc9107c041f6f9822ec285',alternate:'games-pixel-5-light-reviewed-raster.png',alternateSha256:'7052a86deb087178eb2b8565604afc353c1636a8bfd5cec870638dfe32ce4968'}),
  'pixel-5/dark':Object.freeze({primary:'games-pixel-5-dark.png',primarySha256:'61aaba184929bad310fbba64dcf2a087953302ba0d46b116f996b682ba91be49',alternate:'games-pixel-5-dark-reviewed-raster.png',alternateSha256:'9a5a0473c7e30b17ca5d47da88fcb1945525f509b9311126ba9e4cd25aff049f'}),
});

export function knownGamesRasterScope(identity,project,platform){
  return platform==='linux' && project?.use?.browserName==='chromium' && identity?.surface==='games'
    && Object.hasOwn(GAMES_RASTERS,`${identity?.viewport}/${identity?.theme}`);
}

// Exact artifacts16061199996 (light) and16066471026 (Pixel5 dark) originals were visually reviewed.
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
