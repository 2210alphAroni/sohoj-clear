'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const hidden = require('../src/core/hidden');
const safety = require('../src/core/safety');

async function fakeHome(t) {
  const home = await fsp.mkdtemp(path.join(os.tmpdir(), 'sohaj-hidden-'));
  t.after(() => fsp.rm(home, { recursive: true, force: true }));
  const put = async (rel, content) => {
    const full = path.join(home, rel);
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, content);
    return full;
  };
  return { home, put };
}

test('classifyRel: safe / caution / protected / unknown', () => {
  assert.equal(hidden.classifyRel('.cache').category, 'safe');
  assert.equal(hidden.classifyRel('.npm/_cacache').category, 'safe');
  assert.equal(hidden.classifyRel('.local/share/Trash').category, 'safe');
  assert.equal(hidden.classifyRel('.mozilla').category, 'caution');
  assert.equal(hidden.classifyRel('.config/google-chrome').category, 'caution');
  assert.equal(hidden.classifyRel('.local/share/flatpak').category, 'caution');
  assert.equal(hidden.classifyRel('.var/app/org.telegram.desktop').category, 'caution');
  assert.equal(hidden.classifyRel('.ssh').category, 'protected');
  assert.equal(hidden.classifyRel('.ssh/id_ed25519').category, 'protected');
  assert.equal(hidden.classifyRel('.gnupg').category, 'protected');
  assert.equal(hidden.classifyRel('.local/share/keyrings').category, 'protected');
  assert.equal(hidden.classifyRel('.config').category, 'protected');
  assert.equal(hidden.classifyRel('.local').category, 'protected');
  assert.equal(hidden.classifyRel('.bashrc').category, 'protected');
  assert.equal(hidden.classifyRel('.profile').category, 'protected');
  assert.equal(hidden.classifyRel('.some-old-tool').category, 'unknown');
  assert.equal(hidden.classifyRel('../etc/passwd').category, 'protected');
  assert.equal(hidden.classifyRel('Documents/secret').category, 'protected');
});

test('safety.checkProtected locks keys, containers and shell files', async (t) => {
  const { home, put } = await fakeHome(t);
  await put('.ssh/id_ed25519', 'key');
  await put('.bashrc', 'export X=1');
  await fsp.mkdir(path.join(home, '.config', 'app'), { recursive: true });
  const opts = { home, appDirs: [] };
  assert.equal(safety.checkProtected(path.join(home, '.ssh'), opts).protected, true);
  assert.equal(safety.checkProtected(path.join(home, '.ssh', 'id_ed25519'), opts).protected, true);
  assert.equal(safety.checkProtected(path.join(home, '.bashrc'), opts).protected, true);
  assert.equal(safety.checkProtected(path.join(home, '.config'), opts).protected, true);
  assert.equal(safety.checkProtected(path.join(home, '.local'), opts).protected, true);
  // A judged child of a container is not locked by the container rule.
  assert.equal(
    safety.checkProtected(path.join(home, '.config', 'app'), opts).protected, false);
});

test('scanHidden sizes, categories and totals without double counting', async (t) => {
  const { home, put } = await fakeHome(t);
  await put('.cache/big.bin', 'x'.repeat(5000));
  await put('.mozilla/profile/bookmarks', 'y'.repeat(3000));
  await put('.config/app/settings.json', 'z'.repeat(2000));
  await put('.ssh/id_ed25519', 'key');
  await put('.mystery/data', 'q'.repeat(1000));
  await put('Documents/keep.txt', 'keep');

  const result = await hidden.scanHidden(home);
  const byRel = new Map(result.entries.map((e) => [e.rel, e]));
  assert.equal(byRel.get('.cache').category, 'safe');
  assert.equal(byRel.get('.cache').size, 5000);
  assert.equal(byRel.get('.mozilla').category, 'caution');
  assert.equal(byRel.get('.config/app').category, 'caution');
  assert.equal(byRel.get('.config').category, 'protected');
  assert.equal(byRel.get('.config').container, true);
  assert.equal(byRel.get('.ssh').category, 'protected');
  assert.equal(byRel.get('.mystery').category, 'unknown');
  assert.equal(byRel.has('Documents'), false);
  // .config container excluded from totals: 5000+3000+2000+3+1000.
  assert.equal(result.totalSize, 11003);
  assert.equal(result.safeSize, 5000);
  // Largest first.
  assert.equal(result.entries[0].rel, '.cache');
});

test('safe cache clear keeps the folder, removes contents', async (t) => {
  const { home, put } = await fakeHome(t);
  await put('.cache/a.bin', 'x'.repeat(100));
  await put('.cache/sub/b.bin', 'y'.repeat(50));
  const report = await hidden.deleteHidden(hidden.idForRel('.cache'), {
    home, appDirs: [], trashFn: async () => { throw new Error('must not trash cache'); },
    mode: 'permanent',
  });
  assert.equal(report.failed.length, 0);
  assert.equal(report.freedSize, 150);
  assert.equal(fs.existsSync(path.join(home, '.cache')), true);
  assert.deepEqual(await fsp.readdir(path.join(home, '.cache')), []);
});

test('protected entries are refused even when asked directly', async (t) => {
  const { home, put } = await fakeHome(t);
  const key = await put('.ssh/id_ed25519', 'key');
  const rc = await put('.bashrc', 'export X=1');
  for (const rel of ['.ssh', '.ssh/id_ed25519', '.bashrc', '.config', '.local']) {
    const report = await hidden.deleteHidden(hidden.idForRel(rel), {
      home, appDirs: [], trashFn: async () => {}, mode: 'permanent',
    });
    assert.ok(report.error, rel + ' must be refused');
  }
  assert.equal(fs.existsSync(key), true);
  assert.equal(fs.existsSync(rc), true);
});

test('caution entry goes to Trash by default, whole entry', async (t) => {
  const { home, put } = await fakeHome(t);
  await put('.mozilla/profile/bookmarks', 'y'.repeat(10));
  const trashed = [];
  const report = await hidden.deleteHidden(hidden.idForRel('.mozilla'), {
    home, appDirs: [],
    trashFn: async (p) => { trashed.push(p); await fsp.rm(p, { recursive: true }); },
    mode: 'trash',
  });
  assert.equal(report.failed.length, 0);
  assert.deepEqual(trashed, [path.join(home, '.mozilla')]);
  assert.equal(report.movedSize, 10);
  assert.equal(report.freedSize, 0);
});

test('symlinked hidden entry is not followed into its target', async (t) => {
  const { home, put } = await fakeHome(t);
  const outside = await fsp.mkdtemp(path.join(os.tmpdir(), 'sohaj-outside-'));
  t.after(() => fsp.rm(outside, { recursive: true, force: true }));
  await fsp.writeFile(path.join(outside, 'precious.txt'), 'precious');
  await put('.cache/real.bin', 'x'.repeat(10));
  await fsp.symlink(outside, path.join(home, '.cache', 'link'));
  const scan = await hidden.scanHidden(home);
  const cache = scan.entries.find((e) => e.rel === '.cache');
  // Only the real file counts; the symlink target is not measured.
  assert.equal(cache.size, 10 + Buffer.byteLength(outside));
  const report = await hidden.deleteHidden(hidden.idForRel('.cache'), {
    home, appDirs: [], trashFn: async () => {}, mode: 'permanent',
  });
  assert.equal(report.failed.length, 0);
  assert.equal(fs.existsSync(path.join(outside, 'precious.txt')), true);
});

test('scanHidden does not double count nested known caches', async (t) => {
  const { home, put } = await fakeHome(t);
  await put('.npm/_cacache/blob', 'x'.repeat(4000));
  await put('.npm/logs/log.txt', 'y'.repeat(1000));
  await put('.cache/a.bin', 'z'.repeat(500));
  const result = await hidden.scanHidden(home);
  const byRel = new Map(result.entries.map((e) => [e.rel, e]));
  // .npm total includes the cache; totals count each byte once.
  assert.equal(byRel.get('.npm').size, 5000);
  assert.equal(byRel.get('.npm/_cacache').size, 4000);
  assert.equal(result.totalSize, 5500);
  assert.equal(result.safeSize, 4500);
  assert.equal(result.unknownSize, 1000);
});
