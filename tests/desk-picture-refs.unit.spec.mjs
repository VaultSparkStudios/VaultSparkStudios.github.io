import test from 'node:test';
import assert from 'node:assert/strict';
import { deskPictureRefs, checkDeskPictures } from '../scripts/lib/desk-picture-refs.mjs';

test('Desk checks responsive image sources as well as the fallback', () => {
  const html = `<picture>
    <source srcset="../assets/a.avif, /b.avif 2x, /c.avif?size=3 3x">
    <img src="/fallback.webp" srcset="data:image/png;base64,AAAA 1x, /alt.webp 2x">
  </picture>
  <link rel="preload" as="image" imagesrcset="/d.png 360w, https://example.com/offsite.png 720w">
  <!-- <img srcset="/comment.jpg"> -->`;
  assert.deepEqual(deskPictureRefs(html, 'news/index.html'),
    ['alt.webp', 'assets/a.avif', 'b.avif', 'c.avif', 'd.png', 'fallback.webp']);
});

test('missing optional formats and excluded Desk art fail before packaging', () => {
  const html = '<source srcset="/assets/og/news/item.avif"><img src="/assets/og/news/item.webp">';
  assert.throws(() => checkDeskPictures(html, 'news/index.html', ref => ref.endsWith('.webp')), /missing image .*avif/);
  assert.throws(() => checkDeskPictures(html.replace('og/news', 'desk'), 'news/index.html', () => true), /outside the Desk release/);
  checkDeskPictures(html + '<img src="/assets/vaultspark-icon-nav.webp">', 'news/index.html', () => true);
});
