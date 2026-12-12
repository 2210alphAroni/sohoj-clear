'use strict';
/**
 * Real-time watcher tests. Only temporary directories under /tmp —
 * the real home folder is never watched or touched here.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createWatcher } = require('../src/core/watcher');
const safety = require('../src/core/safety');

function waitFor(predicate, timeoutMs) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      if (predicate()) return resolve(true);
      if (Date.now() - started > timeoutMs) {
        return reject(new Error('timed out waiting for watcher callback'));
      }
      setTimeout(tick, 40);
    };
    tick();
  });
}

test('watcher reports create and delete in a watched folder', async () => {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), 'sohaj-watch-test-'));
  const downloads = path.join(base, 'Downloads');
  await fsp.mkdir(downloads);
  const events = [];
  const watcher = createWatcher({
    dirs: [{ id: 'personal', dir: downloads }],
    debounceMs: 80,
    pollMs: 0,
    onChange: (areas) => events.push(areas),
  });
  try {
    assert.ok(watcher.watchedCount >= 1);
    const file = path.join(downloads, 'note.txt');
    await fsp.writeFile(file, 'hello');
    await waitFor(() => events.some((a) => a.includes('personal')), 5000);

    // The rescan the UI would do now sees the new file.
    let scan = await safety.scanPath(downloads);
    assert.strictEqual(scan.fileCount, 1);

    events.length = 0;
    await fsp.rm(file);
    await waitFor(() => events.some((a) => a.includes('personal')), 5000);
    scan = await safety.scanPath(downloads);
    assert.strictEqual(scan.fileCount, 0);
  } finally {
    watcher.close();
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('watcher coalesces bursts into one callback per area', async () => {
  const callbacks = [];
  const fakeWatch = (dir, opts, listener) => {
    fakeWatch.listener = listener;
    return { on() {}, close() {} };
  };
  const watcher = createWatcher({
    dirs: [{ id: 'personal', dir: '/tmp/does-not-matter' }],
    debounceMs: 60,
    pollMs: 0,
    watchFn: fakeWatch,
    statFn: () => ({ mtimeMs: 1 }),
    onChange: (areas) => callbacks.push(areas),
  });
  for (let i = 0; i < 25; i += 1) fakeWatch.listener('change', 'file' + i);
  await new Promise((resolve) => setTimeout(resolve, 220));
  assert.strictEqual(callbacks.length, 1);
  assert.deepStrictEqual(callbacks[0], ['personal']);
  watcher.close();
});

test('watcher survives missing directories and close is idempotent', async () => {
  const watcher = createWatcher({
    dirs: [{ id: 'personal', dir: '/tmp/sohaj-definitely-missing-dir-xyz' }],
    debounceMs: 50,
    pollMs: 0,
    onChange: () => {},
  });
  watcher.close();
  watcher.close();
  assert.ok(fs.existsSync(os.tmpdir()));
});

test('watcher pauses when hidden and resyncs on resume', async () => {
  const callbacks = [];
  const fakeWatch = (dir, opts, listener) => {
    fakeWatch.listener = listener;
    return { on() {}, close() {} };
  };
  const watcher = createWatcher({
    dirs: [{ id: 'hidden', dir: '/tmp/does-not-matter' }],
    debounceMs: 40,
    pollMs: 0,
    watchFn: fakeWatch,
    statFn: () => ({ mtimeMs: 1 }),
    onChange: (areas) => callbacks.push(areas),
  });
  watcher.pause();
  assert.equal(watcher.paused, true);
  fakeWatch.listener('change', 'file');
  await new Promise((resolve) => setTimeout(resolve, 140));
  assert.equal(callbacks.length, 0);
  watcher.resume();
  await new Promise((resolve) => setTimeout(resolve, 140));
  assert.deepEqual(callbacks, [['hidden']]);
  watcher.close();
});
