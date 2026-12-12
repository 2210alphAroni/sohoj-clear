'use strict';
/**
 * Installed-apps listing, one-click install and safe uninstall.
 *
 * Sources: on Linux, dpkg (APT packages), Flatpak and Snap, joined
 * with .desktop entries; on Windows, the registry uninstall entries
 * (read-only); on macOS, the /Applications bundles (read-only).
 * Install/uninstall from inside the app is a Linux feature — on
 * Windows/macOS the list is honest guidance only.
 *
 * Safety rules (same spirit as core/updates.js):
 * - Fixed command allowlist, spawned with argument arrays. No shell,
 *   no interpolation. Package names and app ids are validated with
 *   strict patterns before they can reach a command line, and install
 *   requests are resolved from the curated catalog by id — the
 *   renderer can never invent a package name.
 * - Elevation only through pkexec's graphical password prompt (or
 *   Flatpak's own polkit prompt). The app never sees the password.
 * - Essential / system-critical packages can never be uninstalled
 *   from here: Essential:yes, Priority required/important, and a
 *   curated blocklist (desktop, kernel, package manager, network…).
 * - Uninstall always simulates first (apt-get -s remove) so the user
 *   sees exactly what else would go and how much space is freed.
 * - No purge (configuration stays), no autoremove, no force options.
 *
 * Every system command runs through an injectable runner so tests
 * never touch real apt/dpkg/flatpak/snap on the build machine.
 */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const updates = require('./updates');
const safety = require('./safety');
const platformCore = require('./platform');

const PKEXEC = '/usr/bin/pkexec';
const APT_GET = '/usr/bin/apt-get';
const DPKG_QUERY = '/usr/bin/dpkg-query';
const FLATPAK = '/usr/bin/flatpak';
const SNAP = '/usr/bin/snap';

/* ---------------- name validation ---------------- */

/** Debian package name: lowercase, starts alphanumeric, + . - allowed. */
function isValidAptPackageName(name) {
  return typeof name === 'string' &&
    /^[a-z0-9][a-z0-9+.-]{1,99}$/.test(name) &&
    !name.endsWith('.') && !name.endsWith('-');
}

/** Flatpak app id: reverse-DNS, at least three elements. */
function isValidFlatpakId(id) {
  return typeof id === 'string' && id.length <= 200 &&
    /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z][A-Za-z0-9_-]*){2,}$/.test(id);
}

/** Snap name: lowercase letters, digits and hyphens. */
function isValidSnapName(name) {
  return typeof name === 'string' && /^[a-z0-9][a-z0-9-]{1,63}$/.test(name);
}

/* ---------------- protected packages ---------------- */

/**
 * Packages that must never be removed from this app, by exact name or
 * prefix. Removing any of these can break the desktop, the network,
 * the package manager itself, or the ability to boot.
 */
const PROTECTED_EXACT = new Set([
  'apt', 'dpkg', 'sudo', 'bash', 'dash', 'coreutils', 'util-linux',
  'libc6', 'libstdc++6', 'init', 'systemd', 'udev', 'dbus', 'dbus-daemon',
  'polkitd', 'policykit-1', 'accountsservice', 'udisks2', 'network-manager',
  'wpasupplicant', 'bluez', 'lightdm', 'mdm', 'nemo', 'flatpak', 'snapd',
  'python3', 'perl-base', 'tar', 'gzip', 'grep', 'sed', 'gawk', 'mawk',
  'findutils', 'diffutils', 'hostname', 'login', 'passwd', 'base-files',
  'base-passwd', 'debianutils', 'mount', 'kmod', 'procps', 'psmisc',
  'e2fsprogs', 'grub-common', 'grub2-common', 'shim-signed', 'mokutil',
  'apparmor', 'plymouth', 'xorg', 'xserver-xorg', 'mesa-utils',
  'pulseaudio', 'pipewire', 'wireplumber', 'alsa-utils', 'gvfs',
  'ubuntu-minimal', 'ubuntu-standard', 'mint-meta-core',
  'software-properties-common', 'ca-certificates', 'openssl',
  'libpam-runtime', 'libpam-modules', 'libselinux1', 'tzdata', 'locales',
  'keyboard-configuration', 'console-setup', 'initramfs-tools',
  'cryptsetup', 'lvm2', 'efibootmgr', 'fwupd', 'thermald', 'acpid',
]);
const PROTECTED_PREFIXES = [
  'systemd-', 'cinnamon', 'mint-', 'linux-image', 'linux-headers',
  'linux-modules', 'linux-firmware', 'grub-', 'grub2-', 'shim-',
  'xserver-xorg-', 'libpam-', 'ncurses', 'libncurses', 'gvfs-',
  'gir1.2-', 'plymouth-', 'network-manager-', 'pipewire-',
  'wireplumber-', 'pulseaudio-', 'xorg-', 'mesa-', 'libgl1-mesa',
  'dbus-', 'polkit-', 'udisks2-', 'accountsservice-',
];

/**
 * Can this APT package be uninstalled from the app?
 * @returns {{protected: boolean, reason: string|null}}
 */
function checkPackageProtected(pkg) {
  const reason = 'এটা সিস্টেমের জরুরি অংশ, সরানো যাবে না। সরালে Linux Mint ভেঙে যেতে পারে।';
  if (!pkg || !isValidAptPackageName(pkg.packageName || '')) {
    return { protected: true, reason: 'প্যাকেজের নাম ঠিক নেই, তাই সরানো যাবে না।' };
  }
  if (pkg.essential) return { protected: true, reason };
  if (pkg.priority === 'required' || pkg.priority === 'important') {
    return { protected: true, reason };
  }
  if (PROTECTED_EXACT.has(pkg.packageName)) return { protected: true, reason };
  for (const prefix of PROTECTED_PREFIXES) {
    if (pkg.packageName.startsWith(prefix)) return { protected: true, reason };
  }
  return { protected: false, reason: null };
}

/* ---------------- parsers ---------------- */

/**
 * Parse dpkg-query output produced with:
 *   -f='${Package}\t${Version}\t${Installed-Size}\t${Essential}\t
 *       ${Priority}\t${Section}\t${Architecture}\t${db:Status-Abbrev}\n'
 * Installed-Size is in KiB. Only fully installed ('ii') packages count.
 */
function parseDpkgQuery(output) {
  const packages = [];
  for (const line of String(output || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split('\t');
    if (parts.length < 8) continue;
    const [name, version, sizeKiB, essential, priority, section, arch, status] = parts;
    if (!name || !String(status).startsWith('ii')) continue;
    const kib = parseInt(sizeKiB, 10);
    packages.push({
      packageName: name,
      version: version || '',
      sizeBytes: Number.isNaN(kib) ? 0 : kib * 1024,
      essential: essential === 'yes',
      priority: priority || '',
      section: section || '',
      architecture: arch || '',
    });
  }
  return packages;
}

/** Parse one .desktop file. Returns null for non-app entries. */
function parseDesktopEntry(content) {
  const fields = {};
  let inEntry = false;
  for (const rawLine of String(content || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('[')) {
      inEntry = line === '[Desktop Entry]';
      continue;
    }
    if (!inEntry) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!(key in fields)) fields[key] = line.slice(eq + 1).trim();
  }
  if (fields.Type !== 'Application') return null;
  if (fields.NoDisplay === 'true' || fields.Hidden === 'true') return null;
  if (!fields.Name || !fields.Exec) return null;
  // Exec may be: env FOO=bar /usr/bin/app %U  → binary basename 'app'
  const tokens = fields.Exec.split(/\s+/).filter(Boolean);
  let binary = '';
  for (const token of tokens) {
    if (token === 'env' || /^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) continue;
    binary = path.basename(token.replace(/^"|"$/g, ''));
    break;
  }
  return {
    name: fields['Name[bn]'] || fields.Name,
    nameEn: fields.Name,
    icon: fields.Icon || '',
    execBinary: binary,
    categories: (fields.Categories || '').split(';').filter(Boolean),
    flatpakId: fields['X-Flatpak'] || null,
  };
}

/** "1.2 GB" / "345.6 MB" / "12 kB" → bytes, or null. */
function parseHumanSize(text) {
  const match = String(text || '').trim().match(/^([\d,.]+)\s*([kKMGT]?B)$/);
  if (!match) return null;
  const value = parseFloat(match[1].replace(/,/g, ''));
  const multipliers = { B: 1, kB: 1000, KB: 1000, MB: 1000 ** 2, GB: 1000 ** 3, TB: 1000 ** 4 };
  if (!(match[2] in multipliers) || Number.isNaN(value)) return null;
  return Math.round(value * multipliers[match[2]]);
}

/**
 * Parse `flatpak list --app --columns=application,name,version,size`
 * (tab-separated).
 */
function parseFlatpakList(output) {
  const apps = [];
  for (const line of String(output || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [appId, name, version, size] = line.split('\t');
    if (!appId || !isValidFlatpakId(appId.trim())) continue;
    apps.push({
      appId: appId.trim(),
      name: (name || appId).trim(),
      version: (version || '').trim(),
      sizeBytes: parseHumanSize(size),
    });
  }
  return apps;
}

/** Parse `snap list` output (column table with a header row). */
function parseSnapList(output) {
  const apps = [];
  const lines = String(output || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || /^Name\s+Version/.test(line)) continue;
    const parts = line.trim().split(/\s+/);
    if (parts.length < 2 || !isValidSnapName(parts[0])) continue;
    if (parts[0] === 'core' || parts[0].startsWith('core') ||
        parts[0] === 'snapd' || parts[0] === 'bare') {
      // Base snaps are system plumbing, not user apps.
      continue;
    }
    apps.push({ name: parts[0], version: parts[1] || '' });
  }
  return apps;
}

/**
 * Parse `apt-get -s remove <pkg>` / `apt-get -s install <pkg>` output:
 * what would be removed/installed and the space effect.
 */
function parseAptSimulation(output) {
  const text = String(output || '');
  const removed = [];
  const installed = [];
  for (const line of text.split(/\r?\n/)) {
    let match = line.match(/^Remv\s+(\S+)/);
    if (match) { removed.push(match[1]); continue; }
    match = line.match(/^Inst\s+(\S+)/);
    if (match) installed.push(match[1]);
  }
  const freedMatch = text.match(/After this operation, ([\d,.]+\s*[kKMGT]?B) disk space will be freed/);
  const usedMatch = text.match(/After this operation, ([\d,.]+\s*[kKMGT]?B) of additional disk space will be used/);
  const downloadSize = updates.parseDownloadSize(text);
  return {
    removed,
    installed,
    freedBytes: freedMatch ? parseHumanSize(freedMatch[1]) : null,
    additionalBytes: usedMatch ? parseHumanSize(usedMatch[1]) : null,
    downloadBytes: downloadSize,
  };
}

/* ---------------- command allowlist ---------------- */

/**
 * The exact commands this module may run. `kind` selects one fixed
 * shape; the only variable part is a validated package name / app id.
 */
function buildAppCommand(kind, target) {
  switch (kind) {
    case 'dpkg-list':
      return {
        cmd: DPKG_QUERY,
        args: ['-W', '-f=${Package}\t${Version}\t${Installed-Size}\t${Essential}\t' +
          '${Priority}\t${Section}\t${Architecture}\t${db:Status-Abbrev}\n'],
      };
    case 'flatpak-list':
      return {
        cmd: FLATPAK,
        args: ['list', '--app', '--columns=application,name,version,size'],
      };
    case 'snap-list':
      return { cmd: SNAP, args: ['list'] };
    case 'apt-refresh':
      return { cmd: PKEXEC, args: [APT_GET, 'update'] };
    case 'apt-simulate-install':
      return { cmd: APT_GET, args: ['-s', 'install', target] };
    case 'apt-simulate-remove':
      return { cmd: APT_GET, args: ['-s', 'remove', target] };
    case 'apt-install':
      return {
        cmd: PKEXEC,
        args: [APT_GET, 'install', '-y',
          '-o', 'Dpkg::Options::=--force-confdef',
          '-o', 'Dpkg::Options::=--force-confold', target],
      };
    case 'apt-remove':
      // remove, never purge: configuration files stay, so reinstalling
      // later brings settings back. No autoremove, no force.
      return {
        cmd: PKEXEC,
        args: [APT_GET, 'remove', '-y',
          '-o', 'Dpkg::Options::=--force-confdef',
          '-o', 'Dpkg::Options::=--force-confold', target],
      };
    case 'flatpak-install':
      // Flatpak asks for authorisation through polkit itself.
      return { cmd: FLATPAK, args: ['install', '-y', '--noninteractive', 'flathub', target] };
    case 'flatpak-uninstall':
      return { cmd: FLATPAK, args: ['uninstall', '-y', '--noninteractive', target] };
    case 'snap-remove':
      return { cmd: PKEXEC, args: [SNAP, 'remove', target] };
    default:
      return null;
  }
}

/** Bangla explanation for a failed package command. */
function classifyAppError(output, exitCode) {
  const base = updates.classifyError(output, exitCode);
  if (base.kind !== 'failed') return base;
  const text = String(output || '');
  if (/Unable to locate package|has no installation candidate|Couldn't find any package/i.test(text)) {
    return {
      kind: 'not-found',
      message: 'এই অ্যাপটা এখনকার তালিকায় পাওয়া যাচ্ছে না। “Mint আপডেট” পাতা থেকে নতুন তালিকা এনে আবার চেষ্টা করো।',
    };
  }
  if (/unmet dependencies|held broken packages|dependency problems/i.test(text)) {
    return {
      kind: 'dependencies',
      message: 'অন্য কিছু অ্যাপের সাথে মিলছে না বলে কাজটা আটকে গেছে। জোর করে করা ঠিক হবে না — “Mint আপডেট” পাতা থেকে সব আপডেট দিয়ে আবার চেষ্টা করো।',
    };
  }
  if (/not installed, so not removed|is not installed/i.test(text)) {
    return { kind: 'not-installed', message: 'এই অ্যাপটা বসানো নেই, তাই সরানোর কিছু নেই।' };
  }
  if (/already the newest version|already installed/i.test(text)) {
    return { kind: 'already-installed', message: 'এই অ্যাপটা আগেই বসানো আছে।' };
  }
  return base;
}

/* ---------------- installed apps listing ---------------- */

const DEFAULT_DESKTOP_DIRS = [
  '/usr/share/applications',
  '/usr/local/share/applications',
  '/var/lib/flatpak/exports/share/applications',
  '/var/lib/snapd/desktop/applications',
];

/** Read .desktop entries from the given directories (injectable IO). */
async function readDesktopEntries(dirs, io) {
  const readdir = (io && io.readdir) || ((d) => fsp.readdir(d));
  const readFile = (io && io.readFile) || ((p) => fsp.readFile(p, 'utf8'));
  const entries = [];
  for (const dir of dirs) {
    let names;
    try {
      names = await readdir(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      if (!name.endsWith('.desktop')) continue;
      try {
        const parsed = parseDesktopEntry(await readFile(path.join(dir, name)));
        if (parsed) {
          entries.push({ ...parsed, desktopId: name.slice(0, -'.desktop'.length) });
        }
      } catch {
        // Unreadable entry: skip it, the package list still works.
      }
    }
  }
  return entries;
}

/**
 * Join dpkg packages with desktop entries, Flatpak and Snap apps into
 * one list the UI can show. Pure function — unit-tested with fixtures.
 */
function assembleInstalledApps({ dpkgPackages, desktopEntries, flatpakApps, snapApps }) {
  const items = [];
  const byPackage = new Map();

  for (const pkg of dpkgPackages || []) {
    const check = checkPackageProtected(pkg);
    const item = {
      key: 'apt:' + pkg.packageName,
      name: pkg.packageName,
      packageName: pkg.packageName,
      source: 'apt',
      version: pkg.version,
      sizeBytes: pkg.sizeBytes,
      section: pkg.section,
      essential: pkg.essential,
      priority: pkg.priority,
      isGui: false,
      iconName: '',
      protected: check.protected,
      protectedReason: check.reason,
    };
    byPackage.set(pkg.packageName, item);
    items.push(item);
  }

  const flatpakIds = new Set((flatpakApps || []).map((a) => a.appId));
  for (const entry of desktopEntries || []) {
    if (entry.flatpakId && flatpakIds.has(entry.flatpakId)) continue;
    // Match a desktop entry to its dpkg package: file stem first,
    // then the Exec binary name, then the stem's last segment
    // (org.gnome.TextEditor → gnome-text-editor style misses are fine;
    // the package still appears in the "all packages" list).
    const candidates = [
      entry.desktopId,
      entry.execBinary,
      entry.desktopId.split('.').pop(),
    ].filter(Boolean).map((s) => s.toLowerCase());
    let matched = null;
    for (const candidate of candidates) {
      if (byPackage.has(candidate)) { matched = byPackage.get(candidate); break; }
    }
    if (matched && !matched.isGui) {
      matched.isGui = true;
      matched.name = entry.name;
      matched.iconName = entry.icon;
      matched.desktopId = entry.desktopId;
    }
  }

  for (const app of flatpakApps || []) {
    items.push({
      key: 'flatpak:' + app.appId,
      name: app.name,
      packageName: app.appId,
      source: 'flatpak',
      version: app.version,
      sizeBytes: app.sizeBytes,
      section: '',
      essential: false,
      priority: '',
      isGui: true,
      iconName: '',
      protected: false,
      protectedReason: null,
    });
  }

  for (const app of snapApps || []) {
    items.push({
      key: 'snap:' + app.name,
      name: app.name,
      packageName: app.name,
      source: 'snap',
      version: app.version,
      sizeBytes: null, // snap list does not report sizes
      section: '',
      essential: false,
      priority: '',
      isGui: true,
      iconName: '',
      protected: false,
      protectedReason: null,
    });
  }

  // Biggest first, so large apps are easy to spot. Unknown sizes last.
  items.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
  return items;
}

/**
 * List everything installed. Missing flatpak/snap tools are fine —
 * those sources simply contribute nothing.
 * deps: { spawnFn, existsFn, home, desktopDirs, io }
 */
async function listInstalledApps(deps) {
  const d = deps || {};
  const exists = d.existsFn || fs.existsSync;
  const run = (kind) => updates.runCommand(buildAppCommand(kind), {
    spawnFn: d.spawnFn, timeoutMs: 2 * 60 * 1000,
  });

  const dpkgResult = await run('dpkg-list');
  const dpkgPackages = dpkgResult.code === 0 ? parseDpkgQuery(dpkgResult.stdout) : [];

  let flatpakApps = [];
  if (exists(FLATPAK)) {
    const result = await run('flatpak-list');
    if (result.code === 0) flatpakApps = parseFlatpakList(result.stdout);
  }
  let snapApps = [];
  if (exists(SNAP)) {
    const result = await run('snap-list');
    if (result.code === 0) snapApps = parseSnapList(result.stdout);
  }

  const dirs = [...(d.desktopDirs || DEFAULT_DESKTOP_DIRS)];
  if (d.home) {
    dirs.push(path.join(d.home, '.local', 'share', 'applications'));
    dirs.push(path.join(d.home, '.local', 'share', 'flatpak', 'exports', 'share', 'applications'));
  }
  const desktopEntries = await readDesktopEntries(dirs, d.io);

  const items = assembleInstalledApps({ dpkgPackages, desktopEntries, flatpakApps, snapApps });
  const totalSize = items.reduce((sum, i) => sum + (i.sizeBytes || 0), 0);
  return {
    ok: dpkgResult.code === 0,
    items,
    guiCount: items.filter((i) => i.isGui).length,
    totalCount: items.length,
    totalSize,
    hasFlatpak: exists(FLATPAK),
    hasSnap: exists(SNAP),
  };
}

/** Mark catalog entries that are already installed. Pure function. */
function annotateCatalog(catalog, installedItems) {
  const aptInstalled = new Set();
  const flatpakInstalled = new Set();
  for (const item of installedItems || []) {
    if (item.source === 'apt') aptInstalled.add(item.packageName);
    if (item.source === 'flatpak') flatpakInstalled.add(item.packageName);
  }
  return (catalog || []).map((entry) => ({
    ...entry,
    installed: entry.source === 'apt'
      ? aptInstalled.has(entry.package)
      : flatpakInstalled.has(entry.package),
  }));
}

/* ---------------- install / uninstall ---------------- */

function validateTarget(source, target) {
  if (source === 'apt') return isValidAptPackageName(target);
  if (source === 'flatpak') return isValidFlatpakId(target);
  if (source === 'snap') return isValidSnapName(target);
  return false;
}

/**
 * Preview an install/uninstall without changing anything.
 * APT: real simulation. Flatpak/Snap: honest size estimate only
 * (they have no dry-run), stated as such.
 */
async function simulateAppAction(action, item, deps) {
  const d = deps || {};
  if (!item || !validateTarget(item.source, item.packageName)) {
    return { ok: false, error: { kind: 'invalid', message: 'অ্যাপের নাম ঠিক নেই।' } };
  }
  if (item.source === 'apt') {
    const kind = action === 'install' ? 'apt-simulate-install' : 'apt-simulate-remove';
    const result = await updates.runCommand(buildAppCommand(kind, item.packageName), {
      spawnFn: d.spawnFn, timeoutMs: 2 * 60 * 1000,
    });
    const output = updates.combinedOutput(result);
    if (result.code !== 0) {
      return { ok: false, error: classifyAppError(output, result.code) };
    }
    return { ok: true, simulated: true, ...parseAptSimulation(output) };
  }
  return {
    ok: true,
    simulated: false,
    removed: action === 'uninstall' ? [item.packageName] : [],
    installed: action === 'install' ? [item.packageName] : [],
    freedBytes: action === 'uninstall' ? (item.sizeBytes || null) : null,
    additionalBytes: null,
    downloadBytes: null,
  };
}

/**
 * Install one catalog entry (already resolved + validated by caller).
 * If apt cannot locate the package, refresh the lists once (pkexec)
 * and retry — a fresh Mint often has stale lists.
 * deps: { spawnFn, onLine }
 */
async function installApp(entry, deps) {
  const d = deps || {};
  if (!entry || !validateTarget(entry.source, entry.package)) {
    return { ok: false, error: { kind: 'invalid', message: 'অ্যাপের নাম ঠিক নেই।' } };
  }
  const onLine = d.onLine;
  if (entry.source === 'flatpak') {
    if (onLine) onLine(entry.name + ' বসানো হচ্ছে… ইন্টারনেট থেকে নামতে সময় লাগতে পারে।');
    const result = await updates.runCommand(
      buildAppCommand('flatpak-install', entry.package),
      { spawnFn: d.spawnFn, onLine, timeoutMs: 60 * 60 * 1000 });
    if (result.code !== 0) {
      return { ok: false, error: classifyAppError(updates.combinedOutput(result), result.code) };
    }
    return { ok: true };
  }

  const attempt = () => updates.runCommand(
    buildAppCommand('apt-install', entry.package),
    { spawnFn: d.spawnFn, onLine, timeoutMs: 60 * 60 * 1000 });

  if (onLine) onLine(entry.name + ' বসানো হচ্ছে… পাসওয়ার্ডের জানালা আসতে পারে।');
  let result = await attempt();
  let output = updates.combinedOutput(result);
  if (result.code !== 0 &&
      /Unable to locate package|has no installation candidate/i.test(output)) {
    if (onLine) onLine('তালিকায় পাওয়া যাচ্ছে না — নতুন তালিকা এনে আবার চেষ্টা হচ্ছে…');
    const refreshed = await updates.runCommand(buildAppCommand('apt-refresh'), {
      spawnFn: d.spawnFn, onLine, timeoutMs: 5 * 60 * 1000,
    });
    if (refreshed.code === 0) {
      result = await attempt();
      output = updates.combinedOutput(result);
    }
  }
  if (result.code !== 0) {
    const error = classifyAppError(output, result.code);
    if (error.kind === 'already-installed') return { ok: true, alreadyInstalled: true };
    return { ok: false, error };
  }
  return { ok: true };
}

/**
 * Uninstall one installed item. Protected packages are refused here
 * again, even if the UI was bypassed.
 * deps: { spawnFn, onLine }
 */
async function uninstallApp(item, deps) {
  const d = deps || {};
  if (!item || !validateTarget(item.source, item.packageName)) {
    return { ok: false, error: { kind: 'invalid', message: 'অ্যাপের নাম ঠিক নেই।' } };
  }
  if (item.source === 'apt') {
    const check = checkPackageProtected(item);
    if (check.protected) {
      return { ok: false, error: { kind: 'protected', message: check.reason } };
    }
  }
  const kind = item.source === 'apt'
    ? 'apt-remove'
    : item.source === 'flatpak' ? 'flatpak-uninstall' : 'snap-remove';
  if (d.onLine) d.onLine(item.name + ' সরানো হচ্ছে… পাসওয়ার্ডের জানালা আসতে পারে।');
  const result = await updates.runCommand(buildAppCommand(kind, item.packageName), {
    spawnFn: d.spawnFn, onLine: d.onLine, timeoutMs: 30 * 60 * 1000,
  });
  if (result.code !== 0) {
    const error = classifyAppError(updates.combinedOutput(result), result.code);
    if (error.kind === 'not-installed') return { ok: true, alreadyGone: true };
    return { ok: false, error };
  }
  return { ok: true };
}

/* ---------------- Windows installed apps (read-only) ---------------- */

/**
 * The exact registry queries for installed-program entries. Fixed
 * argument arrays, no shell; reg.exe is addressed by absolute path
 * when SystemRoot is known.
 */
function windowsRegistryCommands(env) {
  const environ = env || {};
  const systemRoot = environ.SystemRoot || environ.windir;
  const reg = systemRoot
    ? path.win32.join(systemRoot, 'System32', 'reg.exe')
    : 'reg.exe';
  const keys = [
    'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
    'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
    'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  ];
  return keys.map((key) => ({ cmd: reg, args: ['query', key, '/s'] }));
}

/**
 * Parse `reg query ...\Uninstall /s` output into program entries.
 * System components, updates/hotfixes and nameless entries are
 * dropped; duplicates (same name+version from several hives) merge.
 */
function parseWindowsUninstallRegistry(output) {
  const entries = [];
  let current = null;
  const flush = () => { if (current) entries.push(current); current = null; };
  for (const line of String(output || '').split(/\r?\n/)) {
    if (/^HKEY_/.test(line)) { flush(); current = {}; continue; }
    if (!current) continue;
    const match = line.match(/^\s{4}(\S+)\s+REG_\w+\s+(.*)$/);
    if (match) current[match[1]] = match[2].trim();
  }
  flush();
  const byKey = new Map();
  for (const entry of entries) {
    const name = (entry.DisplayName || '').trim();
    if (!name) continue;
    if (entry.SystemComponent === '0x1' || entry.SystemComponent === '1') continue;
    if (entry.ParentKeyName) continue;
    if (/^(Update|Hotfix|Security Update)$/i.test(entry.ReleaseType || '')) continue;
    let sizeBytes = null;
    if (entry.EstimatedSize) {
      const raw = entry.EstimatedSize.trim();
      const kib = /^0x/i.test(raw) ? parseInt(raw, 16) : parseInt(raw, 10);
      if (!Number.isNaN(kib) && kib > 0) sizeBytes = kib * 1024;
    }
    const item = {
      name,
      version: (entry.DisplayVersion || '').trim(),
      publisher: (entry.Publisher || '').trim(),
      sizeBytes,
    };
    const key = name.toLowerCase() + '|' + item.version.toLowerCase();
    const existing = byKey.get(key);
    if (!existing || (item.sizeBytes || 0) > (existing.sizeBytes || 0)) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values());
}

/**
 * List installed Windows programs from the registry. Read-only:
 * uninstalling stays with Windows Settings, and the UI says so.
 * deps: { spawnFn, env }
 */
async function listWindowsApps(deps) {
  const d = deps || {};
  const programs = [];
  for (const command of windowsRegistryCommands(d.env || process.env)) {
    const result = await updates.runCommand(command, {
      spawnFn: d.spawnFn, timeoutMs: 2 * 60 * 1000,
    });
    if (result.code === 0) {
      programs.push(...parseWindowsUninstallRegistry(result.stdout));
    }
  }
  // Merge across hives with the same dedupe rule as the parser.
  const byKey = new Map();
  for (const p of programs) {
    const key = p.name.toLowerCase() + '|' + p.version.toLowerCase();
    const existing = byKey.get(key);
    if (!existing || (p.sizeBytes || 0) > (existing.sizeBytes || 0)) {
      byKey.set(key, p);
    }
  }
  const items = Array.from(byKey.values())
    .sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
    .map((p, i) => ({
      key: 'win:' + i,
      name: p.name,
      packageName: p.publisher || 'Windows',
      source: 'windows',
      version: p.version,
      sizeBytes: p.sizeBytes,
      section: '',
      essential: false,
      priority: '',
      isGui: true,
      iconName: '',
      protected: false,
      protectedReason: null,
    }));
  return {
    ok: true,
    items,
    guiCount: items.length,
    totalCount: items.length,
    totalSize: items.reduce((sum, i) => sum + (i.sizeBytes || 0), 0),
    hasFlatpak: false,
    hasSnap: false,
  };
}

/* ---------------- macOS installed apps (read-only) ---------------- */

/**
 * List .app bundles in /Applications and ~/Applications with real
 * sizes. Read-only: uninstalling on macOS means moving the app to
 * the Trash in Finder, and the UI says so.
 * deps: { home, appDirs, readdirFn, scanFn }
 */
async function listMacApps(deps) {
  const d = deps || {};
  const readdir = d.readdirFn || ((dir) => fsp.readdir(dir));
  const scan = d.scanFn || ((p) => safety.scanPath(p));
  const dirs = d.appDirs || ['/Applications',
    ...(d.home ? [path.join(d.home, 'Applications')] : [])];
  const found = [];
  for (const dir of dirs) {
    let names;
    try {
      names = await readdir(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      if (!name.endsWith('.app')) continue;
      found.push({
        name: name.slice(0, -'.app'.length),
        bundlePath: path.join(dir, name),
        location: dir === '/Applications' ? 'Applications' : '~/Applications',
      });
    }
  }
  const items = [];
  let cursor = 0;
  async function worker() {
    while (cursor < found.length) {
      const entry = found[cursor];
      cursor += 1;
      let sizeBytes = null;
      try {
        const result = await scan(entry.bundlePath);
        if (result && result.exists) sizeBytes = result.size;
      } catch {
        // Size unknown is shown honestly as such.
      }
      items.push({
        key: '',
        name: entry.name,
        packageName: entry.location,
        source: 'mac',
        version: '',
        sizeBytes,
        section: '',
        essential: false,
        priority: '',
        isGui: true,
        iconName: '',
        protected: false,
        protectedReason: null,
      });
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  items.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
  items.forEach((item, i) => { item.key = 'mac:' + i; });
  return {
    ok: true,
    items,
    guiCount: items.length,
    totalCount: items.length,
    totalSize: items.reduce((sum, i) => sum + (i.sizeBytes || 0), 0),
    hasFlatpak: false,
    hasSnap: false,
  };
}

/** Installed-apps list for whichever OS this is. */
async function listInstalledAppsForPlatform(platform, deps) {
  const plat = platformCore.normalizePlatform(platform);
  if (plat === 'win32') return listWindowsApps(deps);
  if (plat === 'darwin') return listMacApps(deps);
  return listInstalledApps(deps);
}


module.exports = {
  PKEXEC,
  APT_GET,
  DPKG_QUERY,
  FLATPAK,
  SNAP,
  PROTECTED_EXACT,
  PROTECTED_PREFIXES,
  isValidAptPackageName,
  isValidFlatpakId,
  isValidSnapName,
  validateTarget,
  checkPackageProtected,
  parseDpkgQuery,
  parseDesktopEntry,
  parseHumanSize,
  parseFlatpakList,
  parseSnapList,
  parseAptSimulation,
  buildAppCommand,
  classifyAppError,
  readDesktopEntries,
  assembleInstalledApps,
  listInstalledApps,
  windowsRegistryCommands,
  parseWindowsUninstallRegistry,
  listWindowsApps,
  listMacApps,
  listInstalledAppsForPlatform,
  annotateCatalog,
  simulateAppAction,
  installApp,
  uninstallApp,
};
