import fs from 'node:fs';
import { createHash } from 'node:crypto';

// Regular text can land on either of two pixel rows on GitHub's machines, from the
// same source. On the smallest phone that alone passes the 1.5% limit, so each theme
// needs one reviewed capture of each rendering. Identical files defeat the check.
export const MEMBERSHIP_RASTERS = Object.freeze({
  'iphone-se/light': Object.freeze({
    primary: 'membership-iphone-se-light.png',
    primarySha256: '917523a69315f145c8104d9199aa65d5f3f5461f3618e0c844852dd469e92335',
    alternate: 'membership-iphone-se-light-reviewed-raster.png',
    alternateSha256: '546fcb835b3dd4b7cbd8bb59aa17d9335fe6605ebebae34e143bae19f6a0b510',
  }),
  'iphone-se/dark': Object.freeze({
    primary: 'membership-iphone-se-dark.png',
    primarySha256: 'f92ef0fd52daf1b7e41d1b6a195d64b550735a92545bde0ea2d0e94ac1128ca3',
    alternate: 'membership-iphone-se-dark-reviewed-raster.png',
    alternateSha256: 'eb27ac0147b0b5ff1ebb41022c92f15eeab92cb9d6e523bca6c56e98b6d7d081',
  }),
});

// Smoothing on the rim of the Spark orb varies by one pixel between captures. Losing a
// period changes four pixels and a one-row text shift about 2,800, so both still fail.
export const MEMBERSHIP_ALTERNATE_PIXELS = 3;

export function knownMembershipRasterScope(identity, project, platform) {
  return platform === 'linux' && project?.use?.browserName === 'chromium' &&
    identity?.surface === 'membership' && Object.hasOwn(MEMBERSHIP_RASTERS, `${identity?.viewport}/${identity?.theme}`);
}

// The matcher checks both file hashes before and after comparison.
export async function expectReviewedMembershipRaster({ identity, testInfo, match, platform = process.platform }) {
  const primaryOptions = { fullPage: false, maxDiffPixelRatio: 0.015, animations: 'disabled' };
  const snapshotName = identity.surface + '-' + identity.viewport + '-' + identity.theme + '.png';
  if (!knownMembershipRasterScope(identity, testInfo.project, platform)) {
    return match(snapshotName, primaryOptions);
  }
  if (!['none', 'default'].includes(testInfo.config.updateSnapshots)) throw Error('Reviewed Membership raster requires updateSnapshots none or default');
  const fixture = MEMBERSHIP_RASTERS[`${identity.viewport}/${identity.theme}`];
  if (fixture.primarySha256 === fixture.alternateSha256) throw Error('Reviewed Membership raster pair shows one rendering twice');
  const verifyFixtures = () => {
    for (const [name, expected] of [[fixture.primary, fixture.primarySha256], [fixture.alternate, fixture.alternateSha256]]) {
      const bytes = fs.readFileSync(testInfo.snapshotPath(name, { kind: 'screenshot' }));
      if (createHash('sha256').update(bytes).digest('hex') !== expected) throw Error('Reviewed Membership raster fixture drift: ' + name);
    }
  };
  verifyFixtures();
  try {
    await match(fixture.primary, primaryOptions);
    verifyFixtures();
    return { matched: 'primary' };
  } catch (primaryError) {
    if (primaryError?.matcherResult?.name !== 'toHaveScreenshot') throw primaryError;
    verifyFixtures();
    await match(fixture.alternate, {
      fullPage: false, maxDiffPixels: MEMBERSHIP_ALTERNATE_PIXELS, threshold: 0.2, animations: 'disabled',
    });
    verifyFixtures();
    await testInfo.attach('reviewed-membership-raster-choice', {
      body: Buffer.from(JSON.stringify({ scope: `membership/${identity.viewport}/${identity.theme}/linux/chromium only`,
        primaryMatcherFailed: true, alternateMaxPerceptualPixels: MEMBERSHIP_ALTERNATE_PIXELS, perceptualThreshold: 0.2, ...fixture })),
      contentType: 'application/json',
    });
    return { matched: 'reviewed-alternate' };
  }
}
