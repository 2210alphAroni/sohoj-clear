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
  assert.strictEqual(s.used, 600 * 4096);
  // df convention: used / (used + free) = 600 / 950
  assert.strictEqual(s.usedPercent, 63.2);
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
