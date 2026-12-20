const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Decorative identity artwork. Product names, categories and status remain live text.
const MARKS = {
  scriptorium: '<path d="M280 62c-24-15-52-18-82-12v102c30-6 58-3 82 12 24-15 52-18 82-12V50c-30-6-58-3-82 12z"/><path d="M280 62v102M216 76c16-2 30 0 44 6m-44 18c16-2 30 0 44 6m40-24c14-6 28-8 44-6m-44 30c14-6 28-8 44-6"/>',
  'living-protocol': '<path d="M280 174V92"/><path d="M280 112c-8-40-36-58-74-58 2 40 30 62 74 58z"/><path d="M280 92c6-34 30-50 66-52 0 36-24 56-66 52z"/><path d="M216 174h128M236 190h88"/>',
  atlas: '<circle cx="280" cy="107" r="72"/><ellipse cx="280" cy="107" rx="30" ry="72"/><path d="M208 107h144M219 70h122M219 144h122"/><circle cx="312" cy="70" r="6" fill="currentColor"/>',
  'vaultspark-discovery': '<circle cx="262" cy="92" r="52"/><path d="m300 130 50 50"/><path d="M222 94h18l10-26 18 50 10-24h24"/><path d="M336 44v20m-10-10h20"/>',
  envolt: '<rect x="192" y="46" width="172" height="120" rx="14"/><path d="m196 58 82 62 82-62M196 158l58-56m106 56-58-56"/>',
  'voidfall-companion': '<rect x="222" y="30" width="116" height="152" rx="16"/><path d="M240 106c22-30 58-30 80 0-22 30-58 30-80 0z"/><circle cx="280" cy="106" r="11" fill="currentColor"/><path d="M264 164h32"/>',
  veilos: '<ellipse cx="280" cy="107" rx="91" ry="48" transform="rotate(-26 280 107)"/><ellipse cx="280" cy="107" rx="91" ry="48" transform="rotate(26 280 107)"/><path d="m280 35 62 72-62 72-62-72z"/><circle cx="280" cy="107" r="20"/><circle cx="212" cy="59" r="6" fill="currentColor"/><circle cx="348" cy="155" r="6" fill="currentColor"/>',
  vorn: '<path d="M216 77h-31v59h47m83-59h31v59h-47M246 64l34-23 34 23m-68 85 34 24 34-24"/><circle cx="234" cy="103" r="28"/><circle cx="326" cy="103" r="28"/><circle cx="280" cy="59" r="20"/><circle cx="280" cy="153" r="20"/><circle cx="234" cy="103" r="7" fill="currentColor"/><circle cx="326" cy="103" r="7" fill="currentColor"/>',
  promogrind: '<path d="m203 54 128-9 29 51-28 62-129-10 13-46z"/><path d="m247 127 66-58" stroke-width="8"/><circle cx="251" cy="78" r="15"/><circle cx="312" cy="124" r="15"/><path d="m211 174 34-20m99-114 22-17M190 95h-23"/>',
  velaxis: '<path d="M190 163h173M206 165V48m0 84 42-28 37 9 55-60"/><path d="M238 58v78m-10-53h20v32h-20zm44-49v76m-10-60h20v39h-20zm45-80v69m-10-50h20v34h-20z"/><ellipse cx="282" cy="107" rx="99" ry="35" transform="rotate(-32 282 107)"/>',
  obelisk: '<path d="m280 25 35 30 15 118h-100l15-118z" fill="currentColor" fill-opacity=".1"/><path d="m280 25 35 30 15 118h-100l15-118zm0 0v148m-35-118 35 15 35-15"/><ellipse cx="280" cy="171" rx="84" ry="17"/><path d="M192 185h176M280 8v9m-73 26 12 9m134-9-12 9"/>',
  hashmark: '<rect x="200" y="33" width="164" height="140" rx="19"/><path d="M211 80h142m-142 46h142M255 43l-23 120m91-120-23 120" stroke-width="8"/><path d="M211 57h13m-13 93h13m119-93h10m-10 93h10"/>',
  shadow: '<path d="M202 158c31-100 99-151 156-104-72-6-119 55-119 98 24-58 70-79 113-67-54 27-83 63-97 95z" fill="currentColor" fill-opacity=".22"/><path d="M204 162c37-88 83-129 145-114m-118 116c29-53 65-79 115-79m-91 92c21-31 48-53 79-68" stroke-width="5"/><path d="m190 179 171-13"/>',
  sparkraid: '<path d="m286 24 13 50 47-24-24 47 49 15-51 13 24 48-47-25-13 50-15-51-46 25 23-47-49-13 50-14-24-46 47 24z"/><path d="m292 61-37 55h31l-16 44 48-61h-31z" fill="currentColor" fill-opacity=".4"/>',
  seamline: '<path d="M202 114c0-88 151-88 151-11 0 57-129 21-129 68 0 28 95 23 121-11" stroke-width="4"/><path d="M202 114c0 56 151 57 151-11" stroke-dasharray="3 9"/><circle cx="202" cy="114" r="7" fill="currentColor"/><circle cx="345" cy="160" r="7" fill="currentColor"/><path d="m354 31 16 15-39 43-17-16z"/>',
  concurrent: '<rect x="188" y="43" width="111" height="79" rx="8"/><rect x="239" y="78" width="111" height="79" rx="8"/><path d="M188 63h111M239 98h111m-151-44h3m9 0h3m35 35h3m9 0h3M206 178h136m-112-15v15m90-15v15"/><path d="m209 88 13 11-13 11m32 0h24" stroke-width="3"/>',
  ouren: '<path d="M174 103h29m139 0h29m-106-3c9-10 18-10 27 0"/><rect x="204" y="78" width="62" height="53" rx="22"/><rect x="291" y="78" width="62" height="53" rx="22"/><ellipse cx="278" cy="105" rx="99" ry="73" stroke-dasharray="2 10"/><path d="M232 48c29-13 61-13 90 0m-90 115c29 13 61 13 90 0"/><circle cx="235" cy="104" r="5" fill="currentColor"/><circle cx="322" cy="104" r="5" fill="currentColor"/>',
  syntha: '<path d="M198 97v16m15-33v50m15-67v84m15-104v125m15-103v80m15-56v36m15-16v-5m15-30v70m15-107v142m15-121v101m15-70v36m15-16v-5" stroke-width="7"/><path d="M197 180c35-31 60 27 91-5s53-20 76-2"/>',
};

export function renderProjectIdentity(project) {
  const id = String(project.id || 'studio');
  const mark = MARKS[id] || '<path d="m280 33 73 73-73 73-73-73z"/><circle cx="280" cy="106" r="30"/>';
  return '<div class="project-identity project-identity--' + escapeHtml(id) + '">'
    + '<svg class="project-identity__art" viewBox="0 0 400 220" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + mark + '</g></svg>'
    + '<p class="project-identity__category">' + escapeHtml(project.category || 'Studio project') + '</p>'
    + '<h3 class="project-identity__name">' + escapeHtml(project.name) + '</h3></div>';
}
