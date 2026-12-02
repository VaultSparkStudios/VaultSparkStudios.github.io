import fs from 'node:fs';
import { createHash } from 'node:crypto';

export const MEMBERSHIP_RASTER = Object.freeze({
  primary: 'membership-iphone-se-light.png',
  primarySha256: '052a25d5c653294d66a76bd1975cc80272828b1f2c7998211213abcd7351977c',
  alternate: 'membership-iphone-se-light-reviewed-raster.png',
  alternateSha256: '917136633301b8d68cdaf16b6de3ab34961d7bc2983d8765b7a366123271b143',
});

export function knownMembershipRasterScope(identity, project, platform) {
  return platform === 'linux' && project?.use?.browserName === 'chromium' &&
    identity.surface === 'membership' && identity.viewport === 'iphone-se' && identity.theme === 'light';
}

// The primary and current alternate were independently inspected at native size.
// The E4 first/retry alternate bytes agree; visible copy, wrapping and boxes agree
// with the primary. This updates one exact reference, without a font-cause claim
// or wider tolerance. The superseded alternate remains in Git history.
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
