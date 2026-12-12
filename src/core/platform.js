'use strict';
/**
 * Central platform detection and per-OS capability rules.
 *
 * MintKeeper runs on Linux (Mint/Ubuntu), Windows and macOS. Every
 * place that needs to know "which OS is this, and what may the app
 * honestly offer here" asks this module instead of scattering
 * process.platform checks around. All functions take the platform as
 * an argument so tests can exercise win32/darwin logic on any host.
 */
const path = require('node:path');

const PLATFORMS = ['linux', 'win32', 'darwin'];

/** Normalise to a supported platform; unknown values fall back to linux. */
function normalizePlatform(platform) {
  const p = platform || process.platform;
  return PLATFORMS.includes(p) ? p : 'linux';
}

/** The path implementation matching a platform (for fixtures/tests). */
function pathFor(platform) {
  return normalizePlatform(platform) === 'win32' ? path.win32 : path.posix;
}

/**
 * What the app may offer on each OS. Honest limits live here:
 * - Restore-from-app is only reliable on Linux (freedesktop Trash
 *   layout). On Windows/macOS items sit in the Recycle Bin/Trash and
 *   are restored from there; the app only tracks the records.
 * - System updates and the install catalog are Linux (apt/Flatpak)
 *   features. Windows/macOS manage their own updates, and installed
 *   apps are listed read-only with uninstall guidance.
 */
function platformInfo(platform, opts) {
  const p = normalizePlatform(platform);
  const hasMintupdate = Boolean(opts && opts.hasMintupdate);
  const isLinux = p === 'linux';
  return {
    platform: p,
    isLinux,
    isWindows: p === 'win32',
    isMac: p === 'darwin',
    osName: p === 'win32' ? 'Windows' : p === 'darwin' ? 'macOS' : 'Linux',
    trashName: p === 'win32' ? 'Recycle Bin' : 'Trash',
    canRestoreInApp: isLinux,
    canSystemUpdate: isLinux,
    canInstallCatalog: isLinux,
    canUninstallInApp: isLinux,
    // 'mint' respects Mint's update policy; 'apt' is the generic
    // Ubuntu/Debian fallback; 'managed' means the OS does updates.
    updateMode: !isLinux ? 'managed' : hasMintupdate ? 'mint' : 'apt',
    views: pageSet(p),
  };
}

/** Page ids shown in the nav, per platform. */
function pageSet(platform) {
  const p = normalizePlatform(platform);
  const views = [
    'personal', 'junk', 'partial', 'hidden', 'restore',
    'apps', 'updates', 'commands', 'log',
  ];
  // The whole-disk guide is a Linux Mint reinstall guide; showing it
  // on Windows/macOS would be misleading, so it stays Linux-only.
  if (p === 'linux') views.push('guide');
  return views;
}

/**
 * System directories that must never be deleted.
 * tree=true protects the directory and everything under it;
 * tree=false protects only the directory itself (e.g. /Applications,
 * whose app bundles a user may legitimately move to the Trash).
 */
function systemDirs(platform, env) {
  const p = normalizePlatform(platform);
  const environ = env || {};
  if (p === 'win32') {
    const P = path.win32;
    const systemRoot = environ.SystemRoot || environ.windir || 'C:\\Windows';
    const drive = P.parse(systemRoot).root || 'C:\\';
    const programFiles = environ.ProgramFiles || P.join(drive, 'Program Files');
    const programFilesX86 = environ['ProgramFiles(x86)'] ||
      P.join(drive, 'Program Files (x86)');
    const programData = environ.ProgramData || P.join(drive, 'ProgramData');
    return [
      { dir: systemRoot, tree: true },
      { dir: programFiles, tree: true },
      { dir: programFilesX86, tree: true },
      { dir: programData, tree: true },
      { dir: P.join(drive, 'Recovery'), tree: true },
      { dir: P.join(drive, 'System Volume Information'), tree: true },
    ];
  }
  if (p === 'darwin') {
    return [
      '/System', '/Library', '/usr', '/bin', '/sbin', '/etc', '/var',
      '/private', '/cores', '/opt',
    ].map((dir) => ({ dir, tree: true }))
      .concat([{ dir: '/Applications', tree: false }]);
  }
  return [
    '/usr', '/etc', '/boot', '/bin', '/sbin', '/lib', '/lib64',
    '/var', '/opt', '/root', '/proc', '/sys', '/dev', '/snap', '/run',
  ].map((dir) => ({ dir, tree: true }));
}

/**
 * Home-relative areas that are always protected, per platform.
 * tree entries protect everything under them (keys/passwords);
 * exact entries protect only themselves (container folders and
 * shell/registry startup files) so judged children may still go.
 * kind picks the plain-language reason shown to the user.
 */
function homeProtected(platform) {
  const p = normalizePlatform(platform);
  if (p === 'win32') {
    return {
      tree: [
        { rel: '.ssh', kind: 'keys' },
        { rel: '.gnupg', kind: 'keys' },
        { rel: '.pki', kind: 'keys' },
        { rel: 'AppData/Roaming/Microsoft/Credentials', kind: 'keys' },
        { rel: 'AppData/Local/Microsoft/Credentials', kind: 'keys' },
        { rel: 'AppData/Roaming/Microsoft/Protect', kind: 'keys' },
        { rel: 'AppData/Local/Microsoft/Vault', kind: 'keys' },
        { rel: 'AppData/Local/Microsoft/Windows/WebCache', kind: 'keys' },
      ],
      exact: [
        { rel: 'AppData', kind: 'container' },
        { rel: 'AppData/Local', kind: 'container' },
        { rel: 'AppData/Roaming', kind: 'container' },
        { rel: 'AppData/LocalLow', kind: 'container' },
        // Registry hives living in the profile root.
        { rel: 'NTUSER.DAT', kind: 'keys' },
        { rel: 'ntuser.ini', kind: 'keys' },
      ],
    };
  }
  if (p === 'darwin') {
    return {
      tree: [
        { rel: '.ssh', kind: 'keys' },
        { rel: '.gnupg', kind: 'keys' },
        { rel: '.pki', kind: 'keys' },
        { rel: 'Library/Keychains', kind: 'keys' },
        { rel: 'Library/Preferences', kind: 'keys' },
        { rel: 'Library/Accounts', kind: 'keys' },
      ],
      exact: [
        { rel: 'Library', kind: 'container' },
        { rel: 'Library/Application Support', kind: 'container' },
      ],
    };
  }
  return {
    tree: [
      { rel: '.ssh', kind: 'keys' },
      { rel: '.gnupg', kind: 'keys' },
      { rel: '.pki', kind: 'keys' },
      { rel: '.password-store', kind: 'keys' },
      { rel: '.local/share/keyrings', kind: 'keys' },
      { rel: '.local/share/gvfs-metadata', kind: 'keys' },
      { rel: '.electrum', kind: 'keys' },
      { rel: '.bitcoin', kind: 'keys' },
      { rel: '.ethereum', kind: 'keys' },
    ],
    exact: [
      { rel: '.config', kind: 'container' },
      { rel: '.local', kind: 'container' },
      { rel: '.local/share', kind: 'container' },
      { rel: '.var', kind: 'container' },
      { rel: '.var/app', kind: 'container' },
      ...[
        '.bashrc', '.bash_profile', '.bash_login', '.bash_logout',
        '.profile', '.zshrc', '.zprofile', '.xprofile', '.xsessionrc',
        '.pam_environment', '.dmrc', '.ICEauthority', '.Xauthority',
      ].map((rel) => ({ rel, kind: 'shell' })),
    ],
  };
}

/** Home-relative folders worth watching for app-data changes. */
function hiddenWatchRelDirs(platform) {
  const p = normalizePlatform(platform);
  if (p === 'win32') return ['AppData/Local', 'AppData/Roaming'];
  if (p === 'darwin') return ['Library', 'Library/Caches', 'Library/Application Support'];
  return ['.cache', '.config', '.local/share', '.var/app'];
}

module.exports = {
  PLATFORMS,
  normalizePlatform,
  pathFor,
  platformInfo,
  pageSet,
  systemDirs,
  homeProtected,
  hiddenWatchRelDirs,
};
