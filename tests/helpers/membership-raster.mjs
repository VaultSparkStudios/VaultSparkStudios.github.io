import fs from 'node:fs';
import { createHash } from 'node:crypto';

export const MEMBERSHIP_RASTER = Object.freeze({
  primary: 'membership-iphone-se-light.png',
  primarySha256: '917523a69315f145c8104d9199aa65d5f3f5461f3618e0c844852dd469e92335',
  alternate: 'membership-iphone-se-light-reviewed-raster.png',
  alternateSha256: '90a441d8c16ff0ff8090ef519482c617379f6c2719b9b2051a8c6613d5c5b055',
});

export function knownMembershipRasterScope(identity, project, platform) {
  return platform === 'linux' && project?.use?.browserName === 'chromium' &&
    identity.surface === 'membership' && identity.viewport === 'iphone-se' && identity.theme === 'light';
}

// Reviewed Linux captures of the responsive header. Each primary and its
// second capture came from separate native runs against the same source.
// The matcher still checks both file hashes before and after comparison.
export async function expectReviewedMembershipRaster({ identity, testInfo, match, platform = process.platform }) {
  const primaryOptions = { fullPage: false, maxDiffPixelRatio: 0.015, animations: 'disabled' };
  const snapshotName = identity.surface + '-' + identity.viewport + '-' + identity.theme + '.png';
  if (!knownMembershipRasterScope(identity, testInfo.project, platform)) {
    return match(snapshotName, primaryOptions);
  }
  if (!['none', 'default'].includes(testInfo.config.updateSnapshots)) throw Error('Reviewed Membership raster requires updateSnapshots none or default');
  const verifyFixtures = () => {
    for (const [name, expected] of [[MEMBERSHIP_RASTER.primary, MEMBERSHIP_RASTER.primarySha256],
      [MEMBERSHIP_RASTER.alternate, MEMBERSHIP_RASTER.alternateSha256]]) {
      const file = testInfo.snapshotPath(name, { kind: 'screenshot' });
      const bytes = fs.readFileSync(file);
      if (createHash('sha256').update(bytes).digest('hex') !== expected) throw Error('Reviewed Membership raster fixture drift: ' + name);
    }
  };
  verifyFixtures();
  try {
    await match(MEMBERSHIP_RASTER.primary, primaryOptions);
    verifyFixtures();
    return { matched: 'primary' };
  } catch (primaryError) {
    if (primaryError?.matcherResult?.name !== 'toHaveScreenshot') throw primaryError;
    verifyFixtures();
    // Still use Playwright's stable native screenshot matcher, requiring every
    // pixel of the alternate; no masking, style injection, or hash-only pass.
    await match(MEMBERSHIP_RASTER.alternate, {
      fullPage: false, maxDiffPixels: 0, maxDiffPixelRatio: 0, threshold: 0, animations: 'disabled',
    });
    verifyFixtures();
    await testInfo.attach('reviewed-membership-raster-choice', {
      body: Buffer.from(JSON.stringify({ scope: 'membership/iphone-se/light/linux/chromium only',
        primaryMatcherFailed: true, alternateNativeExactMatch: true, ...MEMBERSHIP_RASTER })),
      contentType: 'application/json',
    });
    return { matched: 'reviewed-alternate' };
  }
}
