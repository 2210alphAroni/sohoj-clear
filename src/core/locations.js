'use strict';
/**
 * The allowlists the app is allowed to scan and clear.
 *
 * These are built in the main process from the user's home directory.
 * The renderer only ever refers to them by id — it can never invent a
 * path for the main process to delete.
 *
 * Personal folders are the same six on Linux, Windows and macOS
 * (macOS calls Videos "Movies"). Light-clean junk locations are
 * per-OS: rebuildable caches and temp folders only — never the
 * user's own files, browser history or passwords.
 */
const path = require('node:path');
const platformCore = require('./platform');

/**
 * Personal folders shown on the main page. `icon` names a renderer icon.
 * Deleting clears the contents and keeps the folder itself, so the
 * operating system, installed apps and browser data are never touched.
 */
const PERSONAL_FOLDER_DEFS = [
  { id: 'desktop', label: 'Desktop (ডেস্কটপ)', dirName: 'Desktop', icon: 'monitor' },
  { id: 'documents', label: 'Documents (নথি)', dirName: 'Documents', icon: 'fileText' },
  { id: 'downloads', label: 'Downloads (ডাউনলোড)', dirName: 'Downloads', icon: 'download' },
  { id: 'pictures', label: 'Pictures (ছবি)', dirName: 'Pictures', icon: 'image' },
  { id: 'videos', label: 'Videos (ভিডিও)', dirName: 'Videos', dirNames: { darwin: 'Movies' }, icon: 'film' },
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
function personalFolders(home, getPath, platform) {
  const plat = platformCore.normalizePlatform(platform);
  const P = platformCore.pathFor(plat);
  return PERSONAL_FOLDER_DEFS.map((def) => {
    const dirName = (def.dirNames && def.dirNames[plat]) || def.dirName;
    const conventional = P.join(home, dirName);
    let dir = conventional;
    if (typeof getPath === 'function') {
      try {
        dir = getPath(def.id);
      } catch {
        dir = conventional;
      }
    }
    if (!dir || P.resolve(dir) === P.resolve(home)) {
      dir = conventional;
    }
    return { id: def.id, label: def.label, icon: def.icon, dir };
  });
}

function linuxJunk(home, environ) {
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

function windowsJunk(home, environ) {
  const P = path.win32;
  const localAppData = environ.LOCALAPPDATA ||
    P.join(home, 'AppData', 'Local');
  const temp = environ.TEMP || environ.TMP || P.join(localAppData, 'Temp');
  return [
    {
      id: 'win-temp',
      label: 'অস্থায়ী ফাইল (Temp)',
      description: 'Windows আর অ্যাপের অস্থায়ী ফাইল। যে ফাইল এখন ব্যবহার হচ্ছে সেটা মোছা যাবে না, বাকিগুলো মুছবে।',
      icon: 'sparkles',
      dir: temp,
    },
    {
      id: 'win-inetcache',
      label: 'ইন্টারনেট ক্যাশ',
      description: 'Windows-এর ইন্টারনেট অস্থায়ী ক্যাশ। মুছলে দরকারে আবার তৈরি হবে।',
      icon: 'globe',
      dir: P.join(localAppData, 'Microsoft', 'Windows', 'INetCache'),
    },
    {
      id: 'win-d3dcache',
      label: 'গ্রাফিক্স ক্যাশ (DirectX)',
      description: 'গ্রাফিক্সের অস্থায়ী ক্যাশ। মুছলে আবার তৈরি হবে।',
      icon: 'gpu',
      dir: P.join(localAppData, 'D3DSCache'),
    },
    {
      id: 'win-crashdumps',
      label: 'ক্র্যাশ রিপোর্ট',
      description: 'অ্যাপ বন্ধ হয়ে যাওয়ার রিপোর্ট ফাইল। মুছলে কোনো ক্ষতি নেই।',
      icon: 'fileText',
      dir: P.join(localAppData, 'CrashDumps'),
    },
  ];
}

function macJunk(home) {
  return [
    {
      id: 'mac-trash',
      label: 'Trash (মুছে ফেলা ফাইল)',
      description: 'Trash-এ ফেলে রাখা ফাইল। এখান থেকে মুছলে আর ফেরত আনা যাবে না।',
      icon: 'trash',
      dir: path.join(home, '.Trash'),
    },
    {
      id: 'mac-caches',
      label: 'অ্যাপের ক্যাশ (Library/Caches)',
      description: 'নানা অ্যাপের অস্থায়ী ক্যাশ। মুছলে অ্যাপগুলো দরকারমতো আবার বানিয়ে নেবে।',
      icon: 'sparkles',
      dir: path.join(home, 'Library', 'Caches'),
    },
    {
      id: 'mac-logs',
      label: 'অ্যাপের লগ',
      description: 'অ্যাপের কাজের লগ ফাইল। মুছলে কোনো ক্ষতি নেই।',
      icon: 'fileText',
      dir: path.join(home, 'Library', 'Logs'),
    },
  ];
}

/**
 * Light-clean junk locations for one OS: temp folders and caches
 * that the system rebuilds by itself. On Windows the Recycle Bin is
 * deliberately not in this list — its contents are emptied from the
 * Recycle Bin itself, and the app says so instead of faking it.
 */
function junkLocations(home, env, platform) {
  const plat = platformCore.normalizePlatform(platform);
  const environ = env || {};
  if (plat === 'win32') return windowsJunk(home, environ);
  if (plat === 'darwin') return macJunk(home);
  return linuxJunk(home, environ);
}

module.exports = { PERSONAL_FOLDER_DEFS, personalFolders, junkLocations };
