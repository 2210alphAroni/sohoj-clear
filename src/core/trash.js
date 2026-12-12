'use strict';
/**
 * Freedesktop Trash handling: listing, restoring and permanently
 * deleting items that this app moved to the Trash.
 *
 * Deleting itself is done by Electron's shell.trashItem (which uses
 * GIO, like the Mint file manager). This module understands the
 * on-disk Trash layout that GIO writes:
 *
 *   ~/.local/share/Trash/files/<name>          the trashed item
 *   ~/.local/share/Trash/info/<name>.trashinfo where it came from
 *
 * so the app can offer a real "ফেরত আনা" (restore) page instead of
 * sending the user to hunt through the file manager.
 *
 * That layout is Linux-only. On Windows/macOS, Electron's
 * shell.trashItem still moves items to the Recycle Bin/Trash, but
 * there is no reliable on-disk contract for restoring them from
 * inside the app — so the app tracks the records and honestly tells
 * the user to restore from the Recycle Bin/Trash itself.
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const safety = require('./safety');
const platformCore = require('./platform');

/**
 * Can this app restore trashed items itself on this OS?
 * Only Linux has the freedesktop layout this module understands.
 */
function restoreCapability(platform) {
  const info = platformCore.platformInfo(platform);
  return { canRestoreInApp: info.canRestoreInApp, trashName: info.trashName };
}

/** Trash directories for a home directory (honours XDG_DATA_HOME). */
function trashDirs(home, env) {
  const dataHome = (env && env.XDG_DATA_HOME) || path.join(home, '.local', 'share');
  const base = path.join(dataHome, 'Trash');
  return { base, filesDir: path.join(base, 'files'), infoDir: path.join(base, 'info') };
}

/** Parse one .trashinfo file's contents. */
function parseTrashInfo(content) {
  let originalPath = null;
  let deletionDate = null;
  for (const line of String(content).split(/\r?\n/)) {
    if (line.startsWith('Path=')) {
      const raw = line.slice('Path='.length).trim();
      try {
        originalPath = decodeURIComponent(raw);
      } catch {
        originalPath = raw;
      }
    } else if (line.startsWith('DeletionDate=')) {
      deletionDate = line.slice('DeletionDate='.length).trim();
    }
  }
  return { originalPath, deletionDate };
}

/** Serialise a .trashinfo file (used by tests to fake GIO's behaviour). */
function formatTrashInfo(originalPath, date) {
  const pad = (n) => String(n).padStart(2, '0');
  const local = date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' +
    pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' +
    pad(date.getMinutes()) + ':' + pad(date.getSeconds());
  return '[Trash Info]\nPath=' + encodeURIComponent(originalPath) +
    '\nDeletionDate=' + local + '\n';
}

/**
 * List every entry currently in the Trash.
 * Returns [{ trashName, filesPath, infoPath, originalPath, deletionDate, exists }]
 */
async function listTrashEntries(dirs) {
  let names;
  try {
    names = await fsp.readdir(dirs.infoDir);
  } catch {
    return [];
  }
  const entries = [];
  for (const name of names) {
    if (!name.endsWith('.trashinfo')) continue;
    const trashName = name.slice(0, -'.trashinfo'.length);
    const infoPath = path.join(dirs.infoDir, name);
    const filesPath = path.join(dirs.filesDir, trashName);
    let parsed = { originalPath: null, deletionDate: null };
    try {
      parsed = parseTrashInfo(await fsp.readFile(infoPath, 'utf8'));
    } catch {
      // Unreadable info file: still list it so it can be cleaned up.
    }
    entries.push({
      trashName,
      filesPath,
      infoPath,
      originalPath: parsed.originalPath,
      deletionDate: parsed.deletionDate,
      exists: fs.existsSync(filesPath),
    });
  }
  return entries;
}

/**
 * Move a target into the Trash the freedesktop way.
 *
 * The app itself deletes through Electron/GIO; this implementation
 * exists so tests can reproduce exactly what GIO leaves on disk, and
 * as a documented reference for the layout restore relies on.
 */
async function moveToTrash(target, dirs, now) {
  await fsp.mkdir(dirs.filesDir, { recursive: true });
  await fsp.mkdir(dirs.infoDir, { recursive: true });
  const baseName = path.basename(target) || 'item';
  let trashName = baseName;
  let counter = 1;
  while (fs.existsSync(path.join(dirs.filesDir, trashName)) ||
         fs.existsSync(path.join(dirs.infoDir, trashName + '.trashinfo'))) {
    trashName = baseName + '.' + counter;
    counter += 1;
  }
  const filesPath = path.join(dirs.filesDir, trashName);
  const infoPath = path.join(dirs.infoDir, trashName + '.trashinfo');
  await fsp.writeFile(infoPath, formatTrashInfo(path.resolve(target), now || new Date()), 'utf8');
  try {
    await movePath(target, filesPath);
  } catch (e) {
    await fsp.rm(infoPath, { force: true }).catch(() => {});
    throw e;
  }
  return { trashName, filesPath, infoPath };
}

/** Rename, falling back to copy+remove across filesystems. */
async function movePath(src, dest) {
  try {
    await fsp.rename(src, dest);
  } catch (e) {
    if (e.code !== 'EXDEV') throw e;
    await fsp.cp(src, dest, { recursive: true, errorOnExist: true });
    await fsp.rm(src, { recursive: true, force: true });
  }
}

/**
 * Find the Trash entry that belongs to one app deletion record.
 *
 * Records created by the app store the trashName when it could be
 * resolved right after deletion; that is matched exactly. Otherwise
 * we match on the original path plus a deletion time close to the
 * record's, skipping entries already claimed by other records.
 */
function findEntryForRecord(record, entries, claimed) {
  const taken = claimed || new Set();
  if (record.trashName) {
    const exact = entries.find((e) => e.trashName === record.trashName && !taken.has(e.trashName));
    if (exact) return exact;
  }
  const recordTime = Date.parse(record.deletedAt || '');
  const candidates = entries.filter((e) =>
    !taken.has(e.trashName) &&
    e.originalPath &&
    path.resolve(e.originalPath) === path.resolve(record.originalPath));
  if (!candidates.length) return null;
  if (Number.isNaN(recordTime)) return candidates[0];
  let best = null;
  let bestDiff = Infinity;
  for (const entry of candidates) {
    const t = Date.parse(entry.deletionDate || '');
    const diff = Number.isNaN(t) ? Infinity : Math.abs(t - recordTime);
    if (diff < bestDiff) { bestDiff = diff; best = entry; }
  }
  // A same-path item trashed long before/after this record is probably
  // not the app's deletion; do not claim it.
  const ONE_HOUR = 60 * 60 * 1000;
  return bestDiff <= ONE_HOUR ? best : null;
}

/**
 * Pair app deletion records with live Trash entries.
 * Each result: { record, entry|null, available }
 * `available` is false when the Trash entry is gone (emptied elsewhere),
 * in which case the item can no longer be restored.
 */
function matchRecords(records, entries) {
  const claimed = new Set();
  return records.map((record) => {
    const entry = findEntryForRecord(record, entries, claimed);
    if (entry) claimed.add(entry.trashName);
    return { record, entry, available: Boolean(entry && entry.exists) };
  });
}

/**
 * A restore destination that never overwrites an existing item:
 * "report.pdf" → "report (ফেরত আনা).pdf" → "report (ফেরত আনা ২).pdf" …
 */
function uniqueRestorePath(dest, isDirectory) {
  if (!fs.existsSync(dest)) return dest;
  const dir = path.dirname(dest);
  const ext = isDirectory ? '' : path.extname(dest);
  const stem = ext ? path.basename(dest, ext) : path.basename(dest);
  let candidate = path.join(dir, stem + ' (ফেরত আনা)' + ext);
  let counter = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, stem + ' (ফেরত আনা ' +
      safety.toBanglaDigits(String(counter)) + ')' + ext);
    counter += 1;
  }
  return candidate;
}

/**
 * Restore one Trash entry to its original location.
 * Never overwrites: if something is already there, the restored item
 * gets a clear " (ফেরত আনা)" suffix and the caller tells the user.
 */
async function restoreEntry(entry, guardOpts) {
  if (!entry || !entry.originalPath) {
    throw new Error('এই জিনিসটা কোথা থেকে এসেছিল, সেই তথ্য পাওয়া যাচ্ছে না।');
  }
  if (!fs.existsSync(entry.filesPath)) {
    throw new Error('Trash-এ এই জিনিসটা আর নেই, ফেরত আনা যাবে না।');
  }
  const check = safety.checkProtected(entry.originalPath, guardOpts);
  if (check.protected) {
    throw new Error(check.reason);
  }
  const st = await fsp.lstat(entry.filesPath);
  const isDirectory = st.isDirectory() && !st.isSymbolicLink();
  const dest = uniqueRestorePath(entry.originalPath, isDirectory);
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  await movePath(entry.filesPath, dest);
  await fsp.rm(entry.infoPath, { force: true });
  return { restoredPath: dest, renamed: dest !== entry.originalPath };
}

/** Permanently delete one Trash entry (the item and its .trashinfo). */
async function permanentlyDeleteEntry(entry) {
  await fsp.rm(entry.filesPath, { recursive: true, force: true });
  await fsp.rm(entry.infoPath, { force: true });
}

module.exports = {
  restoreCapability,
  trashDirs,
  parseTrashInfo,
  formatTrashInfo,
  listTrashEntries,
  moveToTrash,
  movePath,
  findEntryForRecord,
  matchRecords,
  uniqueRestorePath,
  restoreEntry,
  permanentlyDeleteEntry,
};
