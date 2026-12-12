'use strict';
/**
 * electron-builder afterPack hook: strip unused Electron locales.
 * The UI ships its own 12 language packs; Electron's Chromium
 * locales are only needed for bn/en, and dropping the rest saves
 * several MB in every package. Layout differs per OS:
 * - Linux/Windows: <appOutDir>/locales/*.pak
 * - macOS: <App>.app/Contents/Frameworks/Electron Framework.framework/
 *          Resources/*.lproj
 * Anything unexpected is left untouched — this hook must never
 * break a build on any platform.
 */
const fs = require('node:fs');
const path = require('node:path');

const KEEP_PAK = new Set(['bn.pak', 'en-US.pak', 'en-GB.pak']);
const KEEP_LPROJ = new Set(['bn.lproj', 'en.lproj', 'en_GB.lproj', 'en_US.lproj']);

function stripDir(dir, keep, suffix) {
  let removed = 0;
  let bytes = 0;
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return { removed, bytes };
  }
  for (const name of names) {
    if (!name.endsWith(suffix) || keep.has(name)) continue;
    const full = path.join(dir, name);
    try {
      const stat = fs.statSync(full);
      bytes += stat.isDirectory() ? dirSize(full) : stat.size;
      fs.rmSync(full, { recursive: true, force: true });
      removed += 1;
    } catch {
      // Locked or already gone: leave it, the package still works.
    }
  }
  return { removed, bytes };
}

function dirSize(dir) {
  let total = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      total += stat.isDirectory() ? dirSize(full) : stat.size;
    }
  } catch {
    // Best effort for the log line only.
  }
  return total;
}

module.exports = async function afterPack(context) {
  const platform = context.electronPlatformName;
  let result = { removed: 0, bytes: 0 };
  if (platform === 'darwin') {
    const appName = context.packager.appInfo.productFilename;
    const resources = path.join(
      context.appOutDir, appName + '.app', 'Contents', 'Frameworks',
      'Electron Framework.framework', 'Resources');
    result = stripDir(resources, KEEP_LPROJ, '.lproj');
  } else {
    result = stripDir(path.join(context.appOutDir, 'locales'), KEEP_PAK, '.pak');
  }
  if (result.removed) {
    console.log('afterPack: removed ' + result.removed + ' unused locales (' +
      Math.round(result.bytes / 1024 / 1024 * 10) / 10 + ' MB)');
  }
};
