import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/stats-surface.js', import.meta.url), 'utf8');

function element(tag = 'div') {
  const el = { tag, children: [], dataset: {}, className: '', textContent: '' };
  el.append = (...nodes) => el.children.push(...nodes);
  el.replaceChildren = (...nodes) => { el.children = nodes; };
  el.querySelector = (selector) => {
    const match = (node) => (selector.startsWith('.') ? node.className === selector.slice(1) : node.tag === selector);
    const walk = (node) => { for (const child of node.children) { if (match(child)) return child; const hit = walk(child); if (hit) return hit; } return null; };
    return walk(el);
  };
  return el;
}

async function render(ageHours) {
  const at = new Date(Date.now() - ageHours * 3600_000).toISOString();
  const grid = element(); const stamp = element(); const root = element();
  root.dataset.analyticaSurface = 'showcase';
  root.querySelector = (selector) => ({ '[data-analytica-grid]': grid, '[data-analytica-asof]': stamp }[selector] || null);
  const feed = {
    feedVersion: 'analytica-feed-v1', generatedAt: at, refreshSeconds: 86400, showcase: ['a'],
    metrics: [{ id: 'a', label: 'A', value: 1, unitOrDenominator: 'things', period: 'now', computedAt: at, freshnessState: 'fresh' }],
  };
  vm.runInNewContext(source, {
    Date, Intl, Map, Math, Array, Error,
    document: { querySelectorAll: () => [root], querySelector: () => null, createElement: element },
    fetch: async () => ({ ok: true, json: async () => feed }),
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { state: grid.children[0].dataset.state, meta: grid.children[0].querySelector('.analytica-metric__meta').textContent, stamp: stamp.textContent };
}

test('a feed published on schedule reads as fresh', async () => {
  const out = await render(3);
  assert.equal(out.state, 'fresh');
  assert.match(out.stamp, /^Precomputed daily/);
});

test('a feed that stopped publishing reads as stale although it was built fresh', async () => {
  const out = await render(100);
  assert.equal(out.state, 'stale');
  assert.match(out.meta, /· stale$/);
  assert.match(out.stamp, /4 days old, refresh overdue$/);
});
