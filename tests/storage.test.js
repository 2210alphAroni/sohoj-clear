'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { computeStorage } = require('../src/core/storage');

test('computeStorage: total, used, free and percent from statfs', () => {
  // 1000 blocks of 4096, 400 free in total, 350 available to the user
  // (50 blocks are root-reserved).
  const s = computeStorage({ bsize: 4096, blocks: 1000, bfree: 400, bavail: 350 });
  assert.strictEqual(s.total, 4096000);
  assert.strictEqual(s.free, 350 * 4096);
  // Numbers must add up on screen: used + free = total. The 50
  // root-reserved blocks are not available to the user, so they
  // count as used and are also reported separately.
  assert.strictEqual(s.used, 650 * 4096);
  assert.strictEqual(s.used + s.free, s.total);
  assert.strictEqual(s.reserved, 50 * 4096);
  assert.strictEqual(s.usedPercent, 65);
});

test('computeStorage: full and empty disks do not divide by zero', () => {
  const full = computeStorage({ bsize: 4096, blocks: 100, bfree: 0, bavail: 0 });
  assert.strictEqual(full.free, 0);
  assert.strictEqual(full.usedPercent, 100);

  const empty = computeStorage({ bsize: 4096, blocks: 100, bfree: 100, bavail: 100 });
  assert.strictEqual(empty.used, 0);
  assert.strictEqual(empty.usedPercent, 0);

  const zero = computeStorage({ bsize: 0, blocks: 0, bfree: 0, bavail: 0 });
  assert.strictEqual(zero.total, 0);
  assert.strictEqual(zero.usedPercent, 0);
});

test('computeStorage: a real-laptop shape adds up (110 GB disk)', () => {
  // Maisha's laptop photo: total 110 GB, free 41.9 GB, and the old
  // figures showed used 62.3 GB / 60% — which visibly did not add up.
  const GB = 1024 ** 3;
  const s = computeStorage({
    bsize: 4096,
    blocks: Math.round(110 * GB / 4096),
    bfree: Math.round(47.7 * GB / 4096),
    bavail: Math.round(41.9 * GB / 4096),
  });
  assert.ok(Math.abs((s.used + s.free) - s.total) <= 4096);
  assert.ok(Math.abs(s.used / GB - 68.1) < 0.05);
  assert.ok(Math.abs(s.usedPercent - 61.9) < 0.1);
  assert.ok(s.reserved > 5 * GB);
});
