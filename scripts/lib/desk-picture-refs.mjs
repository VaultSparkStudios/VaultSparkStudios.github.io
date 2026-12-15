import { htmlLoadingTags } from './desk-baseline-variant.mjs';
import { isDeskContentPath } from './desk-content-paths.mjs';

// A comma inside a URL (including a data URL) is not a candidate separator.
// Descriptors follow whitespace and end at the next comma.
function* imageCandidates(value) {
  const urls = /[^,\s]\S*/g;
  let match;
  while ((match = urls.exec(value))) {
    yield match[0].replace(/,+$/, '');
    if (match[0].endsWith(',')) continue;
    const separator = value.indexOf(',', urls.lastIndex);
    if (separator < 0) break;
    urls.lastIndex = separator + 1;
  }
}

export function deskPictureRefs(html, file) {
  const origin = 'https://vaultsparkstudios.com';
  const refs = new Set();
  const add = value => {
    if (!value || /^data:/i.test(value)) return;
    const url = new URL(value, origin + '/' + file);
    if (url.origin === origin) refs.add(url.pathname.slice(1));
  };
  for (const {name, attrs} of htmlLoadingTags(html)) {
    if (!['source', 'img', 'link'].includes(name)) continue;
    const set = name === 'link' ? 'imagesrcset' : 'srcset';
    for (const url of imageCandidates(attrs.get(set)?.value ?? '')) add(url);
    if (name === 'img') add(attrs.get('src')?.value);
  }
  return [...refs].sort();
}

export function checkDeskPictures(html, file, exists) {
  for (const ref of deskPictureRefs(html, file)) {
    if (!exists(ref)) throw Error(file + ' references missing image ' + ref);
    // The shared nav icon belongs to the installed shell on both origins.
    if (ref === 'assets/vaultspark-icon-nav.webp') continue;
    if (!isDeskContentPath(ref)) throw Error(file + ' references an image outside the Desk release: ' + ref);
  }
}
