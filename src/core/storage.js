'use strict';
/**
 * Disk-space reporting for the home filesystem.
 *
 * Uses fs.statfs (statvfs) directly — no shelling out to `df` and no
 * parsing of human-readable output.
 */
const fsp = require('node:fs/promises');

/**
 * Turn a raw statfs result into total / used / free bytes.
 *
 * - total: every block on the filesystem.
 * - free:  blocks available to an unprivileged user (bavail) — this is
 *          the number that matters for "how much space do I have left".
 * - used:  total - free, so the three numbers always add up on
 *          screen (used + free = total). The root-reserved blocks
 *          (bfree - bavail) are not available to the user, so they
 *          count as used; `reserved` reports them separately so the
 *          UI can explain that slice in plain words.
 *
 * usedPercent is used / total, from the same figures shown.
 */
function computeStorage(stat) {
  const bsize = Number(stat.bsize) || 0;
  const total = bsize * (Number(stat.blocks) || 0);
  const freeAll = bsize * (Number(stat.bfree) || 0);
  const free = bsize * (Number(stat.bavail) || 0);
  const used = Math.max(0, total - free);
  const reserved = Math.max(0, freeAll - free);
  const usedPercent = total > 0 ? Math.round((used / total) * 1000) / 10 : 0;
  return { total, used, free, reserved, usedPercent };
}

/** Storage figures for the filesystem that holds `dir` (the home dir). */
async function getStorage(dir) {
  const stat = await fsp.statfs(dir);
  return { path: dir, ...computeStorage(stat) };
}

module.exports = { computeStorage, getStorage };
