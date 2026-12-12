'use strict';
/**
 * The allowlists the app is allowed to scan and clear.
 *
 * These are built in the main process from the user's home directory.
 * The renderer only ever refers to them by id — it can never invent a
 * path for the main process to delete.
 */
const path = require('node:path');

/**
 * Personal folders shown on the main page. `icon` names a renderer icon.
 * Deleting clears the contents and keeps the folder itself, so Linux
 * Mint, installed apps and browser data are never touched.
 */
const PERSONAL_FOLDER_DEFS = [
  { id: 'desktop', label: 'Desktop (ডেস্কটপ)', dirName: 'Desktop', icon: 'monitor' },
  { id: 'documents', label: 'Documents (নথি)', dirName: 'Documents', icon: 'fileText' },
  { id: 'downloads', label: 'Downloads (ডাউনলোড)', dirName: 'Downloads', icon: 'download' },
  { id: 'pictures', label: 'Pictures (ছবি)', dirName: 'Pictures', icon: 'image' },
  { id: 'videos', label: 'Videos (ভিডিও)', dirName: 'Videos', icon: 'film' },
  { id: 'music', label: 'Music (গান)', dirName: 'Music', icon: 'music' },
];

/**
 * Resolve personal folder paths.
 *
 * `getPath(key)` is Electron's app.getPath in the app. On Linux without
 * xdg-user-dirs config it can fall back to the home directory itself —
 * home must never be treated as a personal folder, so fall back to the
 * conventional ~/Documents-style path in that case.
 */
function personalFolders(home, getPath) {
  return PERSONAL_FOLDER_DEFS.map((def) => {
    const conventional = path.join(home, def.dirName);
    let dir = conventional;
    if (typeof getPath === 'function') {
      try {
        dir = getPath(def.id);
      } catch {
        dir = conventional;
      }
    }
    if (!dir || path.resolve(dir) === path.resolve(home)) {
      dir = conventional;
    }
    return { id: def.id, label: def.label, icon: def.icon, dir };
  });
}

/**
 * Light-clean junk locations (Linux Mint): Trash contents and caches
 * that the system rebuilds by itself. The user's own files and browser
 * history/passwords are deliberately not in this list.
 */
function junkLocations(home, env) {
  const environ = env || {};
  const cache = environ.XDG_CACHE_HOME || path.join(home, '.cache');
  const dataHome = environ.XDG_DATA_HOME || path.join(home, '.local', 'share');
  return [
    {
      id: 'linux-trash',
      label: 'Trash (মুছে ফেলা ফাইল)',
      description: 'Trash-এ ফেলে রাখা ফাইল। এখান থেকে মুছলে আর ফেরত আনা যাবে না।',
      icon: 'trash',
      dir: path.join(dataHome, 'Trash', 'files'),
      alsoCleanDir: path.join(dataHome, 'Trash', 'info'),
    },
    {
      id: 'linux-thumbnails',
      label: 'ছবির ছোট প্রিভিউ ক্যাশ',
      description: 'ফাইল ম্যানেজারে ছবির ছোট রূপ দেখানোর ক্যাশ। মুছলে আবার তৈরি হবে।',
      icon: 'image',
      dir: path.join(cache, 'thumbnails'),
    },
    {
      id: 'linux-fontconfig',
      label: 'ফন্ট ক্যাশ',
      description: 'ফন্টের ক্যাশ। মুছলে সিস্টেম নিজে আবার বানিয়ে নেবে।',
      icon: 'type',
      dir: path.join(cache, 'fontconfig'),
    },
    {
      id: 'linux-mesa',
      label: 'গ্রাফিক্স শেডার ক্যাশ',
      description: 'গ্রাফিক্সের অস্থায়ী ক্যাশ। মুছলে আবার তৈরি হবে।',
      icon: 'gpu',
      dir: path.join(cache, 'mesa_shader_cache'),
    },
    {
      id: 'linux-pip',
      label: 'pip ডাউনলোড ক্যাশ',
      description: 'Python প্যাকেজের ডাউনলোড ক্যাশ। মুছলে দরকারে আবার ডাউনলোড হবে।',
      icon: 'package',
      dir: path.join(cache, 'pip'),
    },
  ];
}

module.exports = { PERSONAL_FOLDER_DEFS, personalFolders, junkLocations };
