'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const safety = require('../src/core/safety');

async function makeTempTree() {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), 'sohoj-clear-test-'));
  const home = path.join(base, 'home', 'user');
  await fsp.mkdir(path.join(home, 'Documents', 'sub'), { recursive: true });
  await fsp.mkdir(path.join(home, 'Downloads'), { recursive: true });
  await fsp.writeFile(path.join(home, 'Documents', 'a.txt'), 'hello'); // 5
  await fsp.writeFile(path.join(home, 'Documents', 'sub', 'b.txt'), 'hello world'); // 11
  await fsp.writeFile(path.join(home, 'Downloads', 'c.bin'), Buffer.alloc(100));
  return { base, home };
}

test('protected: linux system paths, root, home itself, other users', () => {
  const opts = { home: '/home/user', appDirs: [] };
  for (const p of ['/', '/usr', '/usr/bin', '/etc/passwd', '/boot', '/var/log',
    '/opt/app', '/root', '/home', '/home/user', '/home/other',
    '/home/other/Documents', '/proc/cpuinfo']) {
    assert.strictEqual(safety.checkProtected(p, opts).protected, true, p);
  }
  for (const p of ['/home/user/Documents', '/home/user/Downloads/file.zip',
    '/home/user/.cache/thumbnails', '/media/user/USB/file.txt']) {
    assert.strictEqual(safety.checkProtected(p, opts).protected, false, p);
  }
});

test('protected: app own dirs and ancestors of home/app', () => {
  const opts = {
    home: '/home/user',
    appDirs: ['/home/user/.config/sohoj-clear', '/home/user/Downloads/SohajClear/resources/app.asar'],
  };
  assert.strictEqual(safety.checkProtected('/home/user/.config/sohoj-clear', opts).protected, true);
  assert.strictEqual(safety.checkProtected('/home/user/.config', opts).protected, true);
  assert.strictEqual(safety.checkProtected('/home/user/Downloads/SohajClear', opts).protected, true);
  assert.strictEqual(safety.checkProtected('/home/user/Downloads/other.txt', opts).protected, false);
});

test('scanPath counts files, dirs and sizes without following symlinks', async () => {
  const { base, home } = await makeTempTree();
  try {
    const scan = await safety.scanPath(path.join(home, 'Documents'));
    assert.strictEqual(scan.exists, true);
    assert.strictEqual(scan.fileCount, 2);
    assert.strictEqual(scan.size, 16);
    assert.strictEqual(scan.itemCount, 4); // Documents, a.txt, sub, b.txt

    const outside = path.join(base, 'outside.txt');
    await fsp.writeFile(outside, Buffer.alloc(1000));
    await fsp.symlink(outside, path.join(home, 'Documents', 'link.txt'));
    const scan2 = await safety.scanPath(path.join(home, 'Documents'));
    assert.strictEqual(scan2.fileCount, 3);
    assert.ok(scan2.size < 100, 'symlink target size must not be counted: ' + scan2.size);

    const missing = await safety.scanPath(path.join(home, 'nope'));
    assert.strictEqual(missing.exists, false);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('deleteTargets permanent: deletes only given targets, reports freed size', async () => {
  const { base, home } = await makeTempTree();
  try {
    const opts = { home, appDirs: [], trashFn: async () => {} };
    const target = path.join(home, 'Documents', 'sub');
    const report = await safety.deleteTargets([target], 'permanent', opts);
    assert.strictEqual(report.deleted.length, 1);
    assert.strictEqual(report.freedSize, 11);
    assert.strictEqual(fs.existsSync(target), false);
    assert.strictEqual(fs.existsSync(path.join(home, 'Documents', 'a.txt')), true);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('deleteTargets refuses protected targets even when asked directly', async () => {
  const { base, home } = await makeTempTree();
  try {
    const opts = { home, appDirs: [], trashFn: async () => {} };
    const report = await safety.deleteTargets([home, '/'], 'permanent', opts);
    assert.strictEqual(report.deleted.length, 0);
    assert.strictEqual(report.failed.length, 2);
    assert.strictEqual(fs.existsSync(home), true);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('deleteTargets trash mode uses injected trashFn and frees nothing yet', async () => {
  const { base, home } = await makeTempTree();
  try {
    const trashed = [];
    const opts = {
      home, appDirs: [],
      trashFn: async (p) => { trashed.push(p); await fsp.rm(p, { recursive: true }); },
    };
    const target = path.join(home, 'Downloads', 'c.bin');
    const report = await safety.deleteTargets([target], 'trash', opts);
    assert.deepStrictEqual(trashed, [target]);
    assert.strictEqual(report.movedSize, 100);
    assert.strictEqual(report.freedSize, 0);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('deleteTargets reports missing items as failed, keeps going', async () => {
  const { base, home } = await makeTempTree();
  try {
    const opts = { home, appDirs: [], trashFn: async () => {} };
    const report = await safety.deleteTargets(
      [path.join(home, 'ghost.txt'), path.join(home, 'Documents', 'a.txt')],
      'permanent', opts);
    assert.strictEqual(report.deleted.length, 1);
    assert.strictEqual(report.failed.length, 1);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('symlink to a protected place is refused via realpath', async () => {
  const { base, home } = await makeTempTree();
  try {
    const link = path.join(home, 'evil-link');
    await fsp.symlink('/etc', link);
    const opts = { home, appDirs: [] };
    assert.strictEqual(safety.checkProtected(link, opts).protected, true);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('formatSize uses Bangla digits', () => {
  assert.strictEqual(safety.formatSize(0), '০ বাইট');
  assert.strictEqual(safety.formatSize(2048), '২.০ KB');
});
