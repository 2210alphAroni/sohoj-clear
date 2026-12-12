'use strict';
/**
 * electron-builder afterPack hook: strip unused Electron locales.
 * The UI is Bangla + English; keeping only bn/en saves ~7 MB in the
 * package and nothing else changes.
 */
const fs = require('node:fs');
const path = require('node:path');

const KEEP = new Set(['bn.pak', 'en-US.pak', 'en-GB.pak']);

module.exports = async function afterPack(context) {
  const localesDir = path.join(context.appOutDir, 'locales');
  let removed = 0;
  let bytes = 0;
  try {
    for (const name of fs.readdirSync(localesDir)) {
      if (!KEEP.has(name)) {
        const full = path.join(localesDir, name);
        bytes += fs.statSync(full).size;
        fs.rmSync(full);
        removed += 1;
      }
    }
  } catch {
    // No locales dir: nothing to strip.
  }
  if (removed) {
    console.log('afterPack: removed ' + removed + ' unused locales (' +
      Math.round(bytes / 1024 / 1024 * 10) / 10 + ' MB)');
  }
};
