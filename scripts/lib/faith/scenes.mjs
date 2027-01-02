// Backgrounds for verse images, drawn in the reader's own browser. Nothing is downloaded and nothing is sent.
// ink: the verse. accent: the reference. soft: the credit. foot, top: the parts of the height kept clear for the ground and the sky.
export const SCENES = [
  { id: 'city', name: 'City at dawn', ink: '#ffffff', accent: '#ffd98a', soft: '#f5e8d2', foot: 0.17 },
  { id: 'stars', name: 'Night sky', ink: '#ffffff', accent: '#ffe3a1', soft: '#dfe6fb', foot: 0.14, top: 0.07 },
  { id: 'peaks', name: 'Mountains', ink: '#ffffff', accent: '#ffe2ad', soft: '#f4ead9', foot: 0.28 },
  { id: 'sea', name: 'Sea at sunset', ink: '#ffffff', accent: '#ffe0a3', soft: '#ffeedb', foot: 0.28 },
  { id: 'glass', name: 'Stained glass', ink: '#ffffff', accent: '#ffd36a', soft: '#eadff5', foot: 0.1, top: 0.04 },
  { id: 'light', name: 'Light through clouds', ink: '#ffffff', accent: '#ffeab8', soft: '#eef2fb', foot: 0.12, top: 0.03 },
  { id: 'waters', name: 'Still waters', ink: '#ffffff', accent: '#ffe9b0', soft: '#e4f1ea', foot: 0.24 },
  { id: 'wheat', name: 'Wheat field', ink: '#ffffff', accent: '#ffe08f', soft: '#fff0d4', foot: 0.28 },
  { id: 'candle', name: 'Candlelight', ink: '#fff8ea', accent: '#ffcf70', soft: '#ecd9bb', foot: 0.29 },
  { id: 'desert', name: 'Desert dunes', ink: '#ffffff', accent: '#ffe3b0', soft: '#fbe9d8', foot: 0.26 },
  { id: 'olive', name: 'Olive branch', ink: '#2c2716', accent: '#5e4a0c', soft: '#4f482f', foot: 0.12, top: 0.06 },
  { id: 'plain', name: 'Deep blue', ink: '#ffffff', accent: '#ffd98a', soft: '#d9e0f3', foot: 0.06 },
];

/** Draw one scene across the whole canvas. lit: the book whose tower glows in the city. */
export function drawScene(pen, w, h, id, lit, BOOKS) {
  const u = Math.min(w, h) / 1080, TAU = Math.PI * 2;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + rnd() * (b - a);
  const paint = (g, stops) => { stops.forEach(([at, c]) => g.addColorStop(at, c)); pen.fillStyle = g; };
  const down = (stops, y0 = 0, y1 = h) => { paint(pen.createLinearGradient(0, y0, 0, y1), stops); pen.fillRect(0, y0, w, y1 - y0); };
  const glow = (x, y, r, stops) => { paint(pen.createRadialGradient(x, y, 0, x, y, r), stops); pen.fillRect(x - r, y - r, r * 2, r * 2); };
  const dot = (x, y, r) => { pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill(); };
  // A line of hills: a few slow waves, with smaller ones on top when it is rugged.
  const ridge = (base, tall, rough, fill) => {
    const waves = Array.from({ length: rough ? 7 : 3 }, (_, i) => [between(0.6, 1.4) * (i + 1) * (rough ? 1.9 : 1.1), rnd() * TAU, 1 / (i + 1)]), top = x => base - tall * waves.reduce((n, [f, p, a]) => n + a * (rough ? Math.abs(Math.sin(x / w * f * Math.PI + p)) : Math.sin(x / w * f * Math.PI + p) * 0.6 + 0.3), 0) / 2;
    pen.beginPath(); pen.moveTo(0, h); for (let x = 0; x <= w; x += 4 * u) pen.lineTo(x, top(x)); pen.lineTo(w, h); pen.closePath(); pen.fillStyle = fill; pen.fill(); return top;
  };
  const stars = (n, low) => { for (let i = 0; i < n; i++) { const big = rnd() ** 6; pen.fillStyle = `rgba(${rnd() < 0.3 ? '255,232,190' : '226,235,255'},${(0.25 + rnd() * 0.7).toFixed(2)})`; dot(rnd() * w, rnd() * low, (0.7 + big * 2.4) * u); } };
  const many = n => Math.round(n * (w * h) / (1080 * 1080));

  if (id === 'city') {
    down([[0, '#0b1026'], [0.55, '#2c2347'], [1, '#6b3430']]);
    glow(w / 2, h * 1.05, Math.max(w, h) * 0.62, [[0, 'rgba(255,214,130,.95)'], [0.3, 'rgba(226,132,58,.6)'], [1, 'rgba(226,132,58,0)']]);
    stars(many(90), h * 0.45);
    const ground = h * 0.17, gap = 3 * u, side = 30 * u, step = (w - side * 2 + gap) / BOOKS.length;
    BOOKS.forEach((b, i) => { const tall = ground * (0.14 + 0.86 * Math.sqrt(b.chapters / 150)); pen.fillStyle = b === lit ? '#ffd36a' : '#0d1226'; pen.fillRect(side + i * step, h - tall, step - gap, tall); });
  } else if (id === 'stars') {
    down([[0, '#03050f'], [0.6, '#0c1738'], [1, '#2c3c66']]);
    pen.save(); pen.globalCompositeOperation = 'screen';
    for (let i = 0; i < 150; i++) { const t = rnd(), x = w * (t * 1.3 - 0.15), y = h * (0.95 - t * 0.95) + between(-1, 1) * between(0, 1) * h * 0.16, r = between(50, 190) * u; glow(x, y, r, [[0, rnd() < 0.35 ? 'rgba(150,104,160,.075)' : 'rgba(112,140,214,.085)'], [1, 'rgba(0,0,0,0)']]); }
    pen.restore(); stars(many(620), h);
    const x = w * 0.5, y = 74 * u; glow(x, y, 190 * u, [[0, 'rgba(255,244,214,.85)'], [0.12, 'rgba(255,226,160,.35)'], [1, 'rgba(255,226,160,0)']]);
    for (const [a, b] of [[300, 3], [3, 130]]) { paint(pen.createRadialGradient(x, y, 0, x, y, Math.max(a, b) * u), [[0, 'rgba(255,250,232,.95)'], [1, 'rgba(255,240,200,0)']]); pen.beginPath(); pen.ellipse(x, y, b * u, a * u, 0, 0, TAU); pen.fill(); }
    ridge(h * 0.93, h * 0.035, false, '#0a1024'); ridge(h * 0.97, h * 0.03, false, '#050815');
  } else if (id === 'peaks') {
    down([[0, '#16233f'], [0.45, '#4a4f74'], [0.72, '#b0725f'], [1, '#e7a566']]);
    glow(w * 0.5, h * 0.76, Math.max(w, h) * 0.5, [[0, 'rgba(255,222,160,.8)'], [0.35, 'rgba(250,176,110,.32)'], [1, 'rgba(250,176,110,0)']]);
    [[0.84, 0.15, '#77637a'], [0.89, 0.12, '#4f4a68'], [0.95, 0.1, '#2c3150'], [1.01, 0.08, '#121a33']].forEach(([base, tall, c]) => { ridge(h * base, h * tall, true, c); down([[0, 'rgba(255,214,170,0)'], [1, 'rgba(255,214,170,.1)']], h * (base - 0.05), h); });
    down([[0, 'rgba(10,16,36,.35)'], [0.8, 'rgba(10,16,36,.22)'], [1, 'rgba(10,16,36,0)']], 0, h * 0.8);
  } else if (id === 'sea') {
    const line = h * 0.8, sun = w / 2;
    down([[0, '#1a1c46'], [0.5, '#6b3a68'], [0.8, '#c8603f'], [1, '#f5a14c']], 0, line);
    glow(sun, line, Math.max(w, h) * 0.46, [[0, 'rgba(255,232,170,.95)'], [0.1, 'rgba(255,204,120,.6)'], [1, 'rgba(255,170,90,0)']]);
    pen.fillStyle = '#fff0c4'; dot(sun, line, 74 * u); down([[0, '#a84f3c'], [0.35, '#4b2b54'], [1, '#120f2c']], line, h);
    for (let i = 0; i < many(520); i++) { const d = rnd() ** 1.4, y = line + 3 * u + d * (h - line), reach = (60 + d * 420) * u, x = sun + between(-1, 1) * between(0, 1) * reach; pen.fillStyle = `rgba(255,${200 + Math.round(rnd() * 40)},150,${(0.12 + rnd() * 0.5 * (1 - d * 0.5)).toFixed(2)})`; pen.fillRect(x, y, (14 + d * 74) * u * rnd(), (1 + d * 3.4) * u); }
    down([[0, 'rgba(16,10,40,.34)'], [0.8, 'rgba(16,10,40,.3)'], [1, 'rgba(16,10,40,0)']], 0, line * 0.97);
  } else if (id === 'glass') {
    const x = w / 2, y = h / 2, far = Math.hypot(w, h) / 2, colors = ['#1f4fa8', '#173a86', '#7a1f4b', '#a8323a', '#d08a1e', '#1e7a66', '#5a2d91', '#2f74c0', '#e0b23a', '#8f2447'];
    pen.fillStyle = '#0a0812'; pen.fillRect(0, 0, w, h);
    const rings = Math.ceil(far / (118 * u));
    for (let r = 0; r < rings; r++) {
      const count = 12 * (1 + Math.floor(r / 2)), r0 = r * 118 * u, r1 = r0 + 118 * u, turn = r % 2 ? Math.PI / count : 0;
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + turn, b = (i + 1) / count * TAU + turn, petal = r % 2, tint = colors[(i * 3 + r * 7 + (i % 2) * 4) % colors.length];
        pen.beginPath();
        if (petal) { pen.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); pen.quadraticCurveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos((a + b) / 2) * r1, y + Math.sin((a + b) / 2) * r1); pen.quadraticCurveTo(x + Math.cos(b) * r1, y + Math.sin(b) * r1, x + Math.cos(b) * r0, y + Math.sin(b) * r0); }
        else { pen.arc(x, y, r1, a, b); pen.arc(x, y, Math.max(0.01, r0), b, a, true); }
        pen.closePath(); pen.globalAlpha = between(0.62, 1); pen.fillStyle = tint; pen.fill(); pen.globalAlpha = 1; pen.lineWidth = 8 * u; pen.strokeStyle = '#0a0812'; pen.stroke();
      }
    }
    glow(x, y, far, [[0, 'rgba(8,6,18,.86)'], [0.5, 'rgba(8,6,18,.78)'], [0.72, 'rgba(8,6,18,.5)'], [1, 'rgba(8,6,18,0)']]);
  } else if (id === 'light') {
    down([[0, '#6d84ad'], [0.35, '#3f5680'], [1, '#131f3c']]);
    pen.save(); pen.globalCompositeOperation = 'screen'; const x = w * 0.5, y = -h * 0.08, far = Math.hypot(w, h) * 1.1;
    glow(x, y, far * 0.7, [[0, 'rgba(255,238,190,.85)'], [0.3, 'rgba(255,222,160,.25)'], [1, 'rgba(255,222,160,0)']]);
    for (let i = 0; i < 15; i++) { const a = Math.PI * (0.12 + 0.76 * i / 14) + between(-0.03, 0.03), wide = between(0.012, 0.05); paint(pen.createRadialGradient(x, y, 0, x, y, far), [[0, `rgba(255,240,200,${between(0.14, 0.3).toFixed(2)})`], [1, 'rgba(255,240,200,0)']]); pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a - wide) * far, y + Math.sin(a - wide) * far); pen.lineTo(x + Math.cos(a + wide) * far, y + Math.sin(a + wide) * far); pen.fill(); }
    pen.restore();
    for (const [from, to, n, tint] of [[-0.06, 0.07, 44, '232,238,250'], [0.9, 1.08, 90, '120,142,184'], [0.97, 1.1, 60, '58,78,120']]) for (let i = 0; i < n; i++) glow(rnd() * w, h * between(from, to), between(70, 190) * u * Math.max(1, w / h * 0.7), [[0, `rgba(${tint},.32)`], [0.6, `rgba(${tint},.13)`], [1, `rgba(${tint},0)`]]);
    down([[0, 'rgba(14,24,52,0)'], [0.14, 'rgba(14,24,52,.5)'], [0.7, 'rgba(14,24,52,.34)'], [1, 'rgba(14,24,52,0)']], 0, h);
  } else if (id === 'waters') {
    const line = h * 0.84;
    down([[0, '#14303c'], [0.5, '#3c6a68'], [0.84, '#b9ba86'], [1, '#b9ba86']]);
    glow(w * 0.5, line, Math.max(w, h) * 0.5, [[0, 'rgba(255,240,186,.75)'], [0.4, 'rgba(240,220,150,.25)'], [1, 'rgba(240,220,150,0)']]);
    const tops = [[0.84, 0.13, '#4d7467'], [0.845, 0.085, '#2f5850'], [0.85, 0.05, '#173a37']].map(([b, t, c]) => [ridge(h * b, h * t, false, c), c]);
    down([[0, '#a9b184'], [0.5, '#3f6b62'], [1, '#0f2a30']], line, h);
    tops.forEach(([top, c]) => { pen.globalAlpha = 0.5; pen.fillStyle = c; pen.beginPath(); pen.moveTo(0, line); for (let x = 0; x <= w; x += 4 * u) pen.lineTo(x, line + Math.max(0, line - top(x)) * 0.8); pen.lineTo(w, line); pen.fill(); pen.globalAlpha = 1; });
    for (let i = 0; i < many(150); i++) { const d = rnd(); pen.fillStyle = `rgba(240,246,214,${(0.05 + rnd() * 0.16).toFixed(2)})`; pen.fillRect(rnd() * w, line + d * (h - line), (40 + d * 220) * u * rnd(), (1 + d * 2) * u); }
    down([[0, 'rgba(8,26,32,.4)'], [0.75, 'rgba(8,26,32,.44)'], [1, 'rgba(8,26,32,0)']], 0, h * 0.83);
  } else if (id === 'wheat') {
    down([[0, '#2a1c3d'], [0.45, '#7a3f3c'], [0.8, '#d98b3c'], [1, '#f0b65a']]);
    glow(w * 0.5, h * 0.82, Math.max(w, h) * 0.5, [[0, 'rgba(255,236,170,.9)'], [0.25, 'rgba(255,206,116,.45)'], [1, 'rgba(255,190,100,0)']]);
    for (const [n, tall, c, size] of [[130, 0.17, '#a8692a', 0.7], [100, 0.2, '#70401a', 0.95], [70, 0.22, '#2f1a10', 1.25]]) for (let i = 0; i < Math.round(n * Math.max(1, w / h)); i++) {
      const x = rnd() * w, top = h * (1 - tall * between(0.62, 1)), lean = between(-34, 46) * u, tipX = x + lean;
      pen.strokeStyle = pen.fillStyle = c; pen.lineWidth = 2.4 * size * u; pen.beginPath(); pen.moveTo(x, h); pen.quadraticCurveTo(x, (h + top) / 2, tipX, top); pen.stroke();
      const a = Math.atan2(top - h, lean * 1.8); for (let k = 0; k < 9; k++) for (const s of k === 8 ? [0] : [-1, 1]) { pen.beginPath(); pen.ellipse(tipX + Math.cos(a) * k * 8 * size * u - Math.sin(a) * s * 5 * size * u, top + Math.sin(a) * k * 8 * size * u + Math.cos(a) * s * 5 * size * u, 8 * size * u, 3.3 * size * u, a + s * 0.5, 0, TAU); pen.fill(); }
    }
    down([[0, 'rgba(36,16,30,.4)'], [0.75, 'rgba(36,16,30,.42)'], [1, 'rgba(36,16,30,0)']], 0, h * 0.84);
  } else if (id === 'candle') {
    down([[0, '#0d0705'], [0.7, '#22100a'], [1, '#3a1c0e']]);
    for (let i = 0; i < 46; i++) { const r = between(16, 64) * u, x = rnd() * w, y = between(0.02, 0.96) * h, dim = between(0.03, 0.12); pen.fillStyle = `rgba(255,${150 + Math.round(rnd() * 60)},80,${dim.toFixed(2)})`; dot(x, y, r); }
    const mid = w / 2; for (const [x, tall, wide] of [[-300, 120, 62], [-165, 176, 70], [0, 132, 82], [168, 196, 70], [305, 110, 62]]) {
      const cx = mid + x * u, top = h - tall * u, half = wide * u / 2;
      glow(cx, top - 44 * u, 330 * u, [[0, 'rgba(255,196,96,.5)'], [0.25, 'rgba(255,160,64,.2)'], [1, 'rgba(255,140,50,0)']]);
      paint(pen.createLinearGradient(cx - half, 0, cx + half, 0), [[0, '#8a5a34'], [0.45, '#f6ddb0'], [1, '#9a6840']]); pen.fillRect(cx - half, top, half * 2, h - top); pen.fillStyle = '#ffe9bd'; pen.beginPath(); pen.ellipse(cx, top, half, 8 * u, 0, 0, TAU); pen.fill();
      pen.strokeStyle = '#3a2010'; pen.lineWidth = 4 * u; pen.beginPath(); pen.moveTo(cx, top); pen.lineTo(cx, top - 18 * u); pen.stroke();
      paint(pen.createLinearGradient(0, top - 92 * u, 0, top - 10 * u), [[0, '#fff3c8'], [0.55, '#ffc85a'], [1, '#e8741e']]); pen.beginPath(); pen.moveTo(cx, top - 94 * u); pen.bezierCurveTo(cx + 27 * u, top - 48 * u, cx + 20 * u, top - 12 * u, cx, top - 12 * u); pen.bezierCurveTo(cx - 20 * u, top - 12 * u, cx - 27 * u, top - 48 * u, cx, top - 94 * u); pen.fill();
    }
  } else if (id === 'desert') {
    down([[0, '#1d2150'], [0.45, '#7b4569'], [0.78, '#dd7f58'], [1, '#f6bd7c']]);
    stars(many(120), h * 0.4); glow(w * 0.72, h * 0.72, Math.max(w, h) * 0.4, [[0, 'rgba(255,232,186,.85)'], [0.2, 'rgba(255,196,130,.4)'], [1, 'rgba(255,170,110,0)']]);
    [[0.8, 0.07, '#b8624d', '#8c4247'], [0.87, 0.09, '#94473f', '#632c3b'], [0.96, 0.1, '#5f2a35', '#2b1326']].forEach(([base, tall, a, b]) => { const g = pen.createLinearGradient(0, h * (base - tall), 0, h); g.addColorStop(0, a); g.addColorStop(1, b); ridge(h * base, h * tall, false, g); });
    down([[0, 'rgba(28,16,44,.36)'], [0.8, 'rgba(28,16,44,.4)'], [1, 'rgba(28,16,44,0)']], 0, h * 0.8);
  } else if (id === 'olive') {
    down([[0, '#f8f1de'], [1, '#ecdfc0']]);
    for (let i = 0; i < many(900); i++) { pen.fillStyle = `rgba(120,92,40,${(rnd() * 0.07).toFixed(3)})`; dot(rnd() * w, rnd() * h, between(0.6, 2.2) * u); }
    glow(w / 2, h / 2, Math.hypot(w, h) / 2, [[0, 'rgba(255,252,240,.7)'], [0.7, 'rgba(255,252,240,0)'], [1, 'rgba(140,104,44,.16)']]);
    const branch = (x, y, a, size) => {
      pen.save(); pen.translate(x, y); pen.rotate(a); pen.scale(size * u, size * u); pen.strokeStyle = '#6d5a2c'; pen.lineWidth = 5; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(0, 0); pen.quadraticCurveTo(210, -50, 430, 10); pen.stroke();
      for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { const t = (k + 0.6) / 11.4, px = 430 * t, py = -100 * t * (1 - t) + 10 * t * t; pen.save(); pen.translate(px, py); pen.rotate(s * between(0.5, 0.85) - 0.05); paint(pen.createLinearGradient(0, 0, 92, 0), [[0, '#5d6b34'], [1, s > 0 ? '#8b9a58' : '#74834a']]); pen.beginPath(); pen.moveTo(0, 0); pen.quadraticCurveTo(44, -20, 96, 0); pen.quadraticCurveTo(44, 20, 0, 0); pen.fill(); pen.restore(); if (k % 3 === 1 && s > 0) { pen.fillStyle = '#4b4a24'; pen.beginPath(); pen.ellipse(px + 14, py + 24, 12, 16, 0.3, 0, TAU); pen.fill(); } }
      pen.restore();
    };
    branch(-30 * u, h - 70 * u, -0.1, 0.8); branch(w + 30 * u, 70 * u, Math.PI - 0.1, 0.8);
  } else {
    down([[0, '#0a1330'], [1, '#1b2c5e']]); glow(w / 2, h * 0.42, Math.hypot(w, h) * 0.55, [[0, 'rgba(92,122,204,.3)'], [1, 'rgba(92,122,204,0)']]);
    pen.strokeStyle = 'rgba(255,211,106,.55)'; pen.lineWidth = 3 * u; pen.strokeRect(36 * u, 36 * u, w - 72 * u, h - 72 * u);
  }
}
