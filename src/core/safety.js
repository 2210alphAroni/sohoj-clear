'use strict';
/**
 * MintKeeper (MintKeeper) — safety core.
 *
 * Pure logic with no Electron imports, so it can be unit-tested with
 * node:test. Every deletion in the app goes through these checks in the
 * main process, immediately before anything is removed.
 *
 * The protected-path rules are per-OS (core/platform.js): Linux,
 * Windows and macOS system areas, keys/passwords and container
 * folders are locked on every platform.
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const platformCore = require('./platform');

/** Word the user must type to confirm a permanent deletion. */
const CONFIRM_WORD = 'মুছো';

/** Linux system directories (see platform.systemDirs for all OSes). */
const SYSTEM_DIRS = platformCore.systemDirs('linux').map((d) => d.dir);

/** Normalise a path for comparison: absolute, no trailing separator. */
function norm(p, P) {
  const impl = P || path;
  let resolved = impl.resolve(String(p));
  const root = impl.parse(resolved).root;
  if (resolved.length > root.length && resolved.endsWith(impl.sep)) {
    resolved = resolved.slice(0, -1);
  }
  return resolved;
}

function isSameOrUnder(child, parent, platform) {
  const P = platform ? platformCore.pathFor(platform) : path;
  const c = norm(child, P);
  const par = norm(parent, P);
  // Windows paths are case-insensitive.
  const fold = (s) => (P === path.win32 ? s.toLowerCase() : s);
  if (fold(c) === fold(par)) return true;
  const prefix = par.endsWith(P.sep) ? par : par + P.sep;
  return fold(c).startsWith(fold(prefix));
}

function isAncestorOf(maybeAncestor, target, platform) {
  const P = platform ? platformCore.pathFor(platform) : path;
  return norm(maybeAncestor, P) !== norm(target, P) &&
    isSameOrUnder(target, maybeAncestor, platform);
}

/** Resolve symlinks when the path exists; fall back to the lexical path. */
function realPath(p) {
  const abs = path.resolve(String(p));
  try {
    return fs.realpathSync(abs);
  } catch {
    return abs;
  }
}

/**
 * Decide whether a target may ever be deleted by this app.
 *
 * @param {string} target  Path the user wants to delete.
 * @param {{home: string, appDirs?: string[], platform?: string,
 *          env?: object, realPathFn?: Function}} opts
 * @returns {{protected: boolean, reason: string|null}}
 *   `reason` is a plain Bangla explanation when protected.
 */
function checkProtected(target, opts) {
  if (!target || typeof target !== 'string') {
    return { protected: true, reason: 'কোনো ফাইল বা ফোল্ডার বাছা হয়নি।' };
  }
  const plat = platformCore.normalizePlatform(opts.platform);
  const P = platformCore.pathFor(plat);
  // Symlinks are resolved on the real host. When tests exercise a
  // foreign platform's rules with fixture paths, lexical resolution
  // is the honest equivalent (there is no such disk to resolve).
  const resolveReal = opts.realPathFn ||
    (plat === platformCore.normalizePlatform(process.platform)
      ? realPath
      : (p) => P.resolve(String(p)));
  const resolved = resolveReal(target);
  const home = resolveReal(opts.home);
  const fold = (s) => (plat === 'win32' ? s.toLowerCase() : s);
  const same = (a, b) => fold(norm(a, P)) === fold(norm(b, P));

  if (same(resolved, P.parse(resolved).root)) {
    return { protected: true, reason: 'পুরো ড্রাইভের মূল জায়গা মোছা যাবে না।' };
  }
  if (same(resolved, home)) {
    return {
      protected: true,
      reason: 'তোমার হোম ফোল্ডার নিজে মোছা যাবে না। ভেতরের নির্দিষ্ট ফাইল বা ফোল্ডার বাছো।',
    };
  }
  if (isAncestorOf(resolved, home, plat)) {
    return {
      protected: true,
      reason: 'এই ফোল্ডারের ভেতরে তোমার হোম ফোল্ডার আছে, তাই এটি মোছা যাবে না।',
    };
  }
  // Other users' homes: under the users root but not in our own home.
  const usersRoots = plat === 'linux' ? ['/home']
    : plat === 'darwin' ? ['/Users']
    : [P.dirname(home)];
  for (const root of usersRoots) {
    if (plat === 'win32' &&
        !/^(users|home)$/i.test(P.basename(root))) continue;
    if (isSameOrUnder(resolved, root, plat) &&
        !isSameOrUnder(resolved, home, plat)) {
      return { protected: true, reason: 'অন্য ব্যবহারকারীর ফোল্ডার মোছা যাবে না।' };
    }
  }
  for (const entry of platformCore.systemDirs(plat, opts.env)) {
    const hit = entry.tree
      ? isSameOrUnder(resolved, entry.dir, plat) ||
        isAncestorOf(resolved, entry.dir, plat)
      : same(resolved, entry.dir);
    if (hit) {
      return {
        protected: true,
        reason: 'এটি সিস্টেমের ফোল্ডার। MintKeeper সিস্টেমের ফাইল মোছে না।',
      };
    }
  }
  // App-data protection: keys/passwords and shell/registry startup
  // files must never be deleted, and the container folders
  // themselves (.config, AppData, Library, …) stay — only judged
  // children may go.
  const relToHome = P.relative(home, resolved).split(P.sep).join('/');
  if (relToHome && !relToHome.startsWith('../') && relToHome !== '..') {
    const relFold = fold(relToHome);
    const { tree, exact } = platformCore.homeProtected(plat);
    for (const entry of tree) {
      const rel = fold(entry.rel);
      if (relFold === rel || relFold.startsWith(rel + '/')) {
        return {
          protected: true,
          reason: 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — MintKeeper এটা মুছবে না।',
        };
      }
    }
    for (const entry of exact) {
      if (relFold === fold(entry.rel)) {
        return {
          protected: true,
          reason: entry.kind === 'shell'
            ? 'এটা শেল/লগইন চালুর ফাইল — MintKeeper এটা মুছবে না।'
            : entry.kind === 'keys'
              ? 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — MintKeeper এটা মুছবে না।'
              : 'এটা মূল ফোল্ডার — পুরোটা মোছা যাবে না। ভেতরের নির্দিষ্ট অংশ বাছো।',
        };
      }
    }
  }
  for (const appDir of opts.appDirs || []) {
    if (!appDir) continue;
    const ad = resolveReal(appDir);
    if (isSameOrUnder(resolved, ad, plat) || isAncestorOf(resolved, ad, plat)) {
      return {
        protected: true,
        reason: 'এখানে MintKeeper অ্যাপ নিজে আছে, তাই এটি মোছা যাবে না।',
      };
    }
  }
  return { protected: false, reason: null };
}

/**
 * Scan a file or folder without following symlinked directories.
 * itemCount counts the target itself plus everything inside it.
 *
 * Directories are walked by a small worker pool and entries are
 * stat'ed in batches, so a folder with tens of thousands of files
 * (browser caches, node_modules) measures in a fraction of the time
 * a one-by-one walk takes — without saturating the disk.
 */
async function scanPath(target, opts) {
  const exclude = (opts && opts.exclude) || null;
  const result = {
    path: target, exists: false, isDirectory: false,
    fileCount: 0, dirCount: 0, itemCount: 0, size: 0, errors: [],
  };
  let st;
  try {
    st = await fsp.lstat(target);
  } catch (e) {
    result.errors.push({ path: target, message: e.message });
    return result;
  }
  result.exists = true;
  result.isDirectory = st.isDirectory() && !st.isSymbolicLink();
  if (!result.isDirectory) {
    result.fileCount = 1;
    result.itemCount = 1;
    result.size = st.size;
    return result;
  }
  result.dirCount = 1;
  result.itemCount = 1;

  const queue = [target];
  let active = 0;
  let waiters = [];
  const wake = () => {
    const pending = waiters;
    waiters = [];
    pending.forEach((resolve) => resolve());
  };

  async function processDir(dir) {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch (e) {
      result.errors.push({ path: dir, message: e.message });
      return;
    }
    // Stat in batches: parallel enough to be fast, bounded enough
    // to stay light on CPU and disk.
    const BATCH = 32;
    for (let i = 0; i < entries.length; i += BATCH) {
      const slice = entries.slice(i, i + BATCH);
      const stats = await Promise.all(slice.map(async (entry) => {
        const full = path.join(dir, entry.name);
        try {
          return { full, stat: await fsp.lstat(full) };
        } catch (e) {
          return { full, error: e };
        }
      }));
      for (const { full, stat, error } of stats) {
        if (exclude && exclude.has(full)) continue;
        if (error) {
          result.errors.push({ path: full, message: error.message });
          continue;
        }
        result.itemCount += 1;
        if (stat.isDirectory() && !stat.isSymbolicLink()) {
          result.dirCount += 1;
          queue.push(full);
        } else {
          result.fileCount += 1;
          result.size += stat.size;
        }
      }
      if (queue.length) wake();
    }
  }

  async function worker() {
    for (;;) {
      if (!queue.length) {
        if (active === 0) return;
        await new Promise((resolve) => waiters.push(resolve));
        continue;
      }
      const dir = queue.pop();
      active += 1;
      try {
        await processDir(dir);
      } finally {
        active -= 1;
        wake();
      }
    }
  }

  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  return result;
}

/** List immediate children of a directory (full paths). Missing dir → []. */
async function listChildren(dir) {
  try {
    const names = await fsp.readdir(dir);
    return names.map((n) => path.join(dir, n));
  } catch {
    return [];
  }
}

/**
 * Delete a list of explicit targets.
 *
 * @param {string[]} targets  Paths already chosen by the user in the UI.
 * @param {'trash'|'permanent'} mode
 * @param {{home: string, appDirs?: string[], trashFn: (p: string) => Promise<void>}} opts
 *   trashFn is injected (Electron's shell.trashItem in the app).
 * @returns {Promise<{deleted: object[], failed: object[], freedSize: number, movedSize: number}>}
 *   freedSize counts only permanent deletions — moving to Trash frees
 *   nothing until the Trash is emptied.
 */
async function deleteTargets(targets, mode, opts) {
  const report = { deleted: [], failed: [], freedSize: 0, movedSize: 0 };
  for (const target of targets) {
    const check = checkProtected(target, opts);
    if (check.protected) {
      report.failed.push({ path: target, reason: check.reason });
      continue;
    }
    const scan = await scanPath(target);
    if (!scan.exists) {
      report.failed.push({ path: target, reason: 'ফাইল বা ফোল্ডারটি আর পাওয়া যাচ্ছে না।' });
      continue;
    }
    try {
      if (mode === 'trash') {
        await opts.trashFn(target);
        report.movedSize += scan.size;
      } else {
        await fsp.rm(target, { recursive: true, force: false });
        report.freedSize += scan.size;
      }
      report.deleted.push({ path: target, size: scan.size, itemCount: scan.itemCount });
    } catch (e) {
      report.failed.push({ path: target, reason: friendlyError(e) });
    }
  }
  return report;
}

/** Turn a filesystem error into a plain Bangla explanation. */
function friendlyError(e) {
  if (!e) return 'অজানা সমস্যা হয়েছে।';
  if (e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES') {
    return 'ফাইলটি এখন ব্যবহার হচ্ছে বা অনুমতি নেই, তাই মোছা যায়নি।';
  }
  if (e.code === 'ENOTEMPTY') return 'ফোল্ডারটি পুরোপুরি খালি করা যায়নি।';
  if (e.code === 'ENOENT') return 'ফাইল বা ফোল্ডারটি আর পাওয়া যাচ্ছে না।';
  return 'মোছা যায়নি (' + (e.code || e.message || 'error') + ')।';
}

/** Human-readable size with Bangla digits, e.g. "১.৫ GB". */
function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '০ বাইট';
  const units = ['বাইট', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  const num = i === 0 ? String(Math.round(v)) : v.toFixed(v >= 100 ? 0 : 1);
  return toBanglaDigits(num) + ' ' + units[i];
}

function toBanglaDigits(s) {
  const map = {
    0: '০', 1: '১', 2: '২', 3: '৩', 4: '৪',
    5: '৫', 6: '৬', 7: '৭', 8: '৮', 9: '৯',
  };
  return String(s).replace(/[0-9]/g, (d) => map[d]);
}

module.exports = {
  CONFIRM_WORD,
  SYSTEM_DIRS,
  checkProtected,
  isSameOrUnder,
  isAncestorOf,
  realPath,
  scanPath,
  listChildren,
  deleteTargets,
  friendlyError,
  formatSize,
  toBanglaDigits,
};
