'use strict';
/**
 * Restore round-trip tests. Everything happens in a fake home under
 * /tmp — the real home directory and real Trash are never touched.
 * moveToTrash() reproduces the freedesktop layout GIO leaves on disk.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const trash = require('../src/core/trash');
const safety = require('../src/core/safety');

async function makeFakeHome() {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), 'sohaj-clear-trash-test-'));
  const home = path.join(base, 'home', 'user');
  await fsp.mkdir(path.join(home, 'Documents'), { recursive: true });
  await fsp.mkdir(path.join(home, 'Pictures', 'trip'), { recursive: true });
  await fsp.writeFile(path.join(home, 'Documents', 'report.txt'), 'important report');
  await fsp.writeFile(path.join(home, 'Pictures', 'trip', 'photo.jpg'), Buffer.alloc(64));
  return { base, home, dirs: trash.trashDirs(home, {}) };
}

function recordFor(originalPath, trashName, size) {
  return {
    id: 'rec-' + Math.random().toString(36).slice(2),
    originalPath,
    name: path.basename(originalPath),
    size: size || 0,
    itemCount: 1,
    deletedAt: new Date().toISOString(),
    action: 'সব ব্যক্তিগত ডেটা',
    trashName: trashName || null,
  };
}

test('trash round-trip: delete to trash, listed, restored, content intact', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Documents', 'report.txt');
    const report = await safety.deleteTargets([target], 'trash', {
      home, appDirs: [],
      trashFn: (p) => trash.moveToTrash(p, dirs),
    });
    assert.strictEqual(report.deleted.length, 1);
    assert.strictEqual(fs.existsSync(target), false);

    const entries = await trash.listTrashEntries(dirs);
    assert.strictEqual(entries.length, 1);
    assert.strictEqual(entries[0].originalPath, target);
    assert.strictEqual(entries[0].exists, true);

    const record = recordFor(target, entries[0].trashName, report.deleted[0].size);
    const matched = trash.matchRecords([record], entries);
    assert.strictEqual(matched[0].available, true);

    const result = await trash.restoreEntry(matched[0].entry, { home, appDirs: [] });
    assert.strictEqual(result.restoredPath, target);
    assert.strictEqual(result.renamed, false);
    assert.strictEqual(await fsp.readFile(target, 'utf8'), 'important report');
    assert.strictEqual((await trash.listTrashEntries(dirs)).length, 0);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('restore never overwrites: existing destination gets a clear suffix', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Documents', 'report.txt');
    const moved = await trash.moveToTrash(target, dirs);
    // A new file with the same name appears at the original place.
    await fsp.writeFile(target, 'newer file, must survive');

    const entries = await trash.listTrashEntries(dirs);
    const result = await trash.restoreEntry(entries[0], { home, appDirs: [] });
    assert.strictEqual(result.renamed, true);
    assert.strictEqual(path.basename(result.restoredPath), 'report (ফেরত আনা).txt');
    assert.strictEqual(await fsp.readFile(target, 'utf8'), 'newer file, must survive');
    assert.strictEqual(await fsp.readFile(result.restoredPath, 'utf8'), 'important report');
    assert.ok(moved.trashName);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('restore recreates a deleted parent folder', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Pictures', 'trip');
    await trash.moveToTrash(target, dirs);
    await fsp.rm(path.join(home, 'Pictures'), { recursive: true, force: true });

    const entries = await trash.listTrashEntries(dirs);
    const result = await trash.restoreEntry(entries[0], { home, appDirs: [] });
    assert.strictEqual(result.restoredPath, target);
    assert.strictEqual(fs.existsSync(path.join(target, 'photo.jpg')), true);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('permanent delete from the restore page removes item and info', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Documents', 'report.txt');
    await trash.moveToTrash(target, dirs);
    const entries = await trash.listTrashEntries(dirs);
    await trash.permanentlyDeleteEntry(entries[0]);
    assert.strictEqual(fs.existsSync(entries[0].filesPath), false);
    assert.strictEqual(fs.existsSync(entries[0].infoPath), false);
    assert.strictEqual((await trash.listTrashEntries(dirs)).length, 0);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('emptied-elsewhere items match as unavailable', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Documents', 'report.txt');
    const moved = await trash.moveToTrash(target, dirs);
    const record = recordFor(target, moved.trashName, 16);
    // Someone empties the Trash from the file manager.
    await fsp.rm(dirs.base, { recursive: true, force: true });

    const entries = await trash.listTrashEntries(dirs);
    const matched = trash.matchRecords([record], entries);
    assert.strictEqual(matched[0].available, false);
    assert.strictEqual(matched[0].entry, null);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('same name from different folders matches by original path', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    await fsp.mkdir(path.join(home, 'Downloads'), { recursive: true });
    const a = path.join(home, 'Documents', 'same.txt');
    const b = path.join(home, 'Downloads', 'same.txt');
    await fsp.writeFile(a, 'from documents');
    await fsp.writeFile(b, 'from downloads');
    await trash.moveToTrash(a, dirs);
    await trash.moveToTrash(b, dirs);

    const entries = await trash.listTrashEntries(dirs);
    assert.strictEqual(entries.length, 2);
    // Records without trashName must still pair up correctly.
    const matched = trash.matchRecords([recordFor(b), recordFor(a)], entries);
    assert.strictEqual(matched[0].entry.originalPath, b);
    assert.strictEqual(matched[1].entry.originalPath, a);

    const result = await trash.restoreEntry(matched[0].entry, { home, appDirs: [] });
    assert.strictEqual(await fsp.readFile(result.restoredPath, 'utf8'), 'from downloads');
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('restore into a protected place is refused', async () => {
  const { base, home, dirs } = await makeFakeHome();
  try {
    const target = path.join(home, 'Documents', 'report.txt');
    await trash.moveToTrash(target, dirs);
    const entries = await trash.listTrashEntries(dirs);
    const evil = { ...entries[0], originalPath: '/etc/report.txt' };
    await assert.rejects(
      () => trash.restoreEntry(evil, { home, appDirs: [] }),
      /সিস্টেমের ফোল্ডার/,
    );
    // The trashed file is still there, untouched.
    assert.strictEqual(fs.existsSync(entries[0].filesPath), true);
  } finally {
    await fsp.rm(base, { recursive: true, force: true });
  }
});

test('trashinfo parsing handles percent-encoded Bangla paths', () => {
  const original = '/home/user/Documents/আমার ফাইল.txt';
  const content = trash.formatTrashInfo(original, new Date(2026, 11, 12, 15, 30, 5));
  const parsed = trash.parseTrashInfo(content);
  assert.strictEqual(parsed.originalPath, original);
  assert.strictEqual(parsed.deletionDate, '2026-12-12T15:30:05');
});
