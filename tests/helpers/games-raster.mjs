import fs from 'node:fs';
import {createHash} from 'node:crypto';

export const GAMES_RASTERS=Object.freeze({
  'iphone-13/light':Object.freeze({primary:'games-iphone-13-light.png',primarySha256:'d0f2d28e2185c34394c1ff48fef353bd3bd7fded7e3a0166faf6c2858c80356b',alternate:'games-iphone-13-light-reviewed-raster.png',alternateSha256:'2dc10371eb1405a2b791718a44d915f9b7d0a6d6c4ff0dbf01c204d86b7dc80b'}),
  'iphone-13/dark':Object.freeze({primary:'games-iphone-13-dark.png',primarySha256:'73fac08b3a9bdd48a1996325d809dc6b922902b766333acad2dc6dede2a4628d',alternate:'games-iphone-13-dark-reviewed-raster.png',alternateSha256:'65f236ef222090230aff021af18d8dbd03d25628368ea54630b093725731a1a9'}),
  'pixel-5/light':Object.freeze({primary:'games-pixel-5-light.png',primarySha256:'d00897ab7218d802954bfa5edc866c10c57ed5ecbace53e3343ded02d7c9edbd',alternate:'games-pixel-5-light-reviewed-raster.png',alternateSha256:'6f6868f724f6937d015ef32b2f862d8594c28109548529f8456a6c5f51488013'}),
  'pixel-5/dark':Object.freeze({primary:'games-pixel-5-dark.png',primarySha256:'0ce597e1f042ae456c8c3d3b8012f5743bd6da3d98e58b8131cb404942df4afd',alternate:'games-pixel-5-dark-reviewed-raster.png',alternateSha256:'958eb47cb274ad1d8d583cf4aa0165176996718f73363ce107584544dbd2225c'}),
});

// The approved second captures show this News headline. It changes several times a
// day, and the second comparison allows no difference at all.
export const GAMES_RASTER_HEADLINE='The Misplaced Neighbors Update';
export async function pinGamesHeadline(page){
  await page.locator('.site-header [data-desk-wire]:is([data-desk-wire-state="live"],[data-desk-wire-state="latest"]) [data-desk-wire-headline]')
    .evaluate((node,text)=>{
      if(!node.textContent.trim())throw Error('The live News headline is blank');
      node.textContent=text;
    },GAMES_RASTER_HEADLINE);
}

export function knownGamesRasterScope(identity,project,platform){
  return platform==='linux' && project?.use?.browserName==='chromium' && identity?.surface==='games'
    && Object.hasOwn(GAMES_RASTERS,`${identity?.viewport}/${identity?.theme}`);
}

// The intro paragraph can land on either of two pixel rows in the same source, so
// each case needs one reviewed capture of each. Identical files defeat the check.
// Reviewed Linux captures of the responsive header. Each primary and its
// second capture came from separate native runs against the same source.
// The matcher still checks both file hashes before and after comparison.
export async function expectReviewedGamesRaster({identity,testInfo,match,platform=process.platform}){
  const primaryOptions={fullPage:false,maxDiffPixelRatio:0.015,animations:'disabled'};
  if(!knownGamesRasterScope(identity,testInfo.project,platform))return match(`${identity.surface}-${identity.viewport}-${identity.theme}.png`,primaryOptions);
  if(!['none','default'].includes(testInfo.config.updateSnapshots))throw Error('Reviewed Games raster requires updateSnapshots none or default');
  const fixture=GAMES_RASTERS[`${identity.viewport}/${identity.theme}`];
  if(fixture.primarySha256===fixture.alternateSha256)throw Error('Reviewed Games raster pair shows one rendering twice');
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
