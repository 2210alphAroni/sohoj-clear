'use strict';
/**
 * MintKeeper (MintKeeper) — safety core.
 *
 * Pure logic with no Electron imports, so it can be unit-tested with
 * node:test. Every deletion in the app goes through these checks in the
 * main process, immediately before anything is removed.
 *
 * Linux Mint only: the protected-path rules below are Linux rules.
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

/** Word the user must type to confirm a permanent deletion. */
const CONFIRM_WORD = 'মুছো';

/** System directories this app must never delete, or delete inside. */
const SYSTEM_DIRS = [
  '/usr', '/etc', '/boot', '/bin', '/sbin', '/lib', '/lib64',
  '/var', '/opt', '/root', '/proc', '/sys', '/dev', '/snap', '/run',
];

/** Normalise a path for comparison: absolute, no trailing separator. */
function norm(p) {
  let resolved = path.resolve(String(p));
  if (resolved.length > 1 && resolved.endsWith(path.sep)) {
    resolved = resolved.slice(0, -1);
  }
  return resolved;
}

function isSameOrUnder(child, parent) {
  const c = norm(child);
  const par = norm(parent);
  if (c === par) return true;
  const prefix = par.endsWith(path.sep) ? par : par + path.sep;
  return c.startsWith(prefix);
}

function isAncestorOf(maybeAncestor, target) {
  return norm(maybeAncestor) !== norm(target) &&
    isSameOrUnder(target, maybeAncestor);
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
 * @param {{home: string, appDirs?: string[]}} opts
 * @returns {{protected: boolean, reason: string|null}}
 *   `reason` is a plain Bangla explanation when protected.
 */
function checkProtected(target, opts) {
  if (!target || typeof target !== 'string') {
    return { protected: true, reason: 'কোনো ফাইল বা ফোল্ডার বাছা হয়নি।' };
  }
  const resolved = realPath(target);
  const home = realPath(opts.home);

  if (norm(resolved) === '/') {
    return { protected: true, reason: 'পুরো ড্রাইভের মূল জায়গা মোছা যাবে না।' };
  }
  if (norm(resolved) === norm(home)) {
    return {
      protected: true,
      reason: 'তোমার হোম ফোল্ডার নিজে মোছা যাবে না। ভেতরের নির্দিষ্ট ফাইল বা ফোল্ডার বাছো।',
    };
  }
  if (isAncestorOf(resolved, home)) {
    return {
      protected: true,
      reason: 'এই ফোল্ডারের ভেতরে তোমার হোম ফোল্ডার আছে, তাই এটি মোছা যাবে না।',
    };
  }
  // Other users' homes: under /home but not inside the user's own home.
  if (isSameOrUnder(resolved, '/home') && !isSameOrUnder(resolved, home)) {
    return { protected: true, reason: 'অন্য ব্যবহারকারীর ফোল্ডার মোছা যাবে না।' };
  }
  for (const dir of SYSTEM_DIRS) {
    if (isSameOrUnder(resolved, dir) || isAncestorOf(resolved, dir)) {
      return {
        protected: true,
        reason: 'এটি সিস্টেমের ফোল্ডার। MintKeeper সিস্টেমের ফাইল মোছে না।',
      };
    }
  }
  // Hidden-file protection: keys/passwords and shell startup files
  // must never be deleted, and the container folders themselves
  // (.config, .local, …) stay — only judged children may go.
  const relToHome = path.relative(home, resolved).split(path.sep).join('/');
  const protectedHidden = [
    '.ssh', '.gnupg', '.pki', '.password-store',
    '.local/share/keyrings', '.local/share/gvfs-metadata',
    '.electrum', '.bitcoin', '.ethereum',
  ];
  for (const rel of protectedHidden) {
    if (relToHome === rel || relToHome.startsWith(rel + '/')) {
      return {
        protected: true,
        reason: 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — MintKeeper এটা মুছবে না।',
      };
    }
  }
  const containerHidden = ['.config', '.local', '.local/share', '.var', '.var/app'];
  if (containerHidden.includes(relToHome)) {
    return {
      protected: true,
      reason: 'এটা মূল ফোল্ডার — পুরোটা মোছা যাবে না। ভেতরের নির্দিষ্ট অংশ বাছো।',
    };
  }
  const shellFiles = [
    '.bashrc', '.bash_profile', '.bash_login', '.bash_logout',
    '.profile', '.zshrc', '.zprofile', '.xprofile', '.xsessionrc',
    '.pam_environment', '.dmrc', '.ICEauthority', '.Xauthority',
  ];
  if (shellFiles.includes(relToHome)) {
    return {
      protected: true,
      reason: 'এটা শেল/লগইন চালুর ফাইল — MintKeeper এটা মুছবে না।',
    };
  }
  for (const appDir of opts.appDirs || []) {
    if (!appDir) continue;
    const ad = realPath(appDir);
    if (isSameOrUnder(resolved, ad) || isAncestorOf(resolved, ad)) {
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
