import test from 'node:test';
import assert from 'node:assert/strict';
import { shardFor } from '../scripts/build-llms-full-shards.mjs';

const project = { name: 'Forge', slug: 'vaultspark-forge', vaultStatus: 'FORGE' };

test('private or invalid destinations never become public citations', () => {
  for (const liveUrl of [
    'https://forge.staging.vaultsparkstudios.com', 'https://Staging.voidfall-companion.pages.dev/',
    'http://localhost:4444/', 'https://127.0.0.1/', 'https://[::1]/', 'not a URL',
    'https://user@example.com/', 'javascript:void(0)',
  ]) {
    const shard = shardFor({ ...project, liveUrl });
    assert.ok(!shard.includes(liveUrl));
    assert.doesNotMatch(shard, /^- Live:/m);
    assert.ok(shard.includes('cite the canonical URL https://vaultsparkstudios.com/games/vaultspark-forge/.'));
  }
});

test('an existing production address remains the preferred citation', () => {
  const liveUrl = 'https://example.com/public/';
  const shard = shardFor({ ...project, liveUrl });
  assert.ok(shard.includes('- Live: ' + liveUrl));
  assert.ok(shard.includes('cite the canonical URL ' + liveUrl + '.'));
});

test('no invented route for an uncataloged project with only staging', () => {
  const shard = shardFor({ ...project, slug: 'uncataloged-test', liveUrl: 'https://staging.example.com' });
  assert.doesNotMatch(shard, /How to cite|staging\.example/);
});
