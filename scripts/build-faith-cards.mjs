#!/usr/bin/env node
/**
 * Draw the preview image people see when a Faith link is shared: one per book,
 * and one for the section. The book's own tower is lit in the skyline.
 *
 * Usage: node scripts/build-faith-cards.mjs [name …]      writes assets/faith/og-faith*.png, or only the ones named
 * Run it only when the design or the book list changes; the images are committed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { BOOKS } from './lib/faith/books.mjs';

const OUT = path.resolve(import.meta.dirname, '../assets/faith');
const page = (title, line, lit) => `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;font-family:Georgia,serif;color:#fff;background:radial-gradient(60% 75% at 50% 112%,#ffe2a0 0,#e8923f 28%,rgba(196,92,48,.55) 52%,transparent 78%),linear-gradient(#111a38,#3a2f58 52%,#8a4a4a)}
h1{position:absolute;left:0;right:0;top:${title.length > 13 ? 112 : 92}px;margin:0;text-align:center;font-weight:400;letter-spacing:-.02em;line-height:1;font-size:${title.length > 13 ? 112 : 150}px;text-shadow:0 4px 40px rgba(0,0,0,.35)}
p{position:absolute;left:0;right:0;top:272px;margin:0;text-align:center;font-size:34px;color:#ffeccb}
small{position:absolute;left:44px;top:34px;font:700 24px system-ui,sans-serif;color:#ffd36a}
div{position:absolute;left:36px;right:36px;bottom:0;height:270px;display:flex;align-items:flex-end;gap:4px}i{flex:1;background:linear-gradient(#2b2438,#10162b 40%);border-top:3px solid rgba(255,214,130,.55)}i.on{background:#ffd36a;border-color:#fff3d0;box-shadow:0 0 44px 8px rgba(255,211,106,.75)}
</style><small>VaultSpark Studios · Faith</small><h1>${title}</h1><p>${line}</p><div>${BOOKS.map(b => `<i class="${b === lit ? 'on' : ''}" style="height:${(Math.sqrt(b.chapters / 150) * 100).toFixed(1)}%"></i>`).join('')}</div>`;

const only = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let bytes = 0;
for (const [file, title, line, lit] of [['og-faith', 'Read the Bible', 'All 66 books. Every verse has its own link.', null],
  ['og-faith-compare', 'Compare versions', 'Seven translations, word for word, side by side', null],
  ['og-faith-topics', 'Verses by topic', 'Worry, grief, hope, love and more', null],
  ['og-faith-series', 'FAITH on film', 'A cinematic Bible series, one chapter at a time', BOOKS.at(-1)],
  ['og-faith-versions', 'Bible versions', 'Seven public domain translations, and how to choose', null],
  ...BOOKS.map(b => [`og-faith-${b.slug}`, b.name, `World English Bible Classic · ${b.chapters} ${b.chapters === 1 ? 'chapter' : 'chapters'}`, b])].filter(([name]) => !only.length || only.includes(name))) {
  await tab.setContent(page(title, line, lit));
  const info = await sharp(await tab.screenshot()).png({ palette: true, colours: 128, dither: 0.6, effort: 8 }).toFile(path.join(OUT, `${file}.png`));
  bytes += info.size;
}
await browser.close();
console.log(`build-faith-cards: ${BOOKS.length + 1} images, ${(bytes / 1e6).toFixed(1)} MB`);
