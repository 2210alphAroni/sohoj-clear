'use strict';
/**
 * MintKeeper — Your computer, cared for. (formerly সহজ ক্লিয়ার /
 * Sohoj Clear) Electron main process for Linux (Mint/Ubuntu),
 * Windows and macOS. Per-OS capabilities live in core/platform.js:
 * system updates + install catalog are Linux features, restore-
 * from-app is Linux-only, and Windows/macOS get honest guidance
 * instead of fake buttons.
 *
 * The renderer is sandboxed and never touches the filesystem or a
 * command line. It asks for scans/deletions/installs by id; every
 * real path and package name is resolved here from allowlists
 * (core/locations.js, core/catalog.js, the last installed-apps scan)
 * and re-validated immediately before anything happens.
 *
 * Security posture:
 * - contextIsolation + sandbox, no Node in the renderer, strict CSP.
 * - Navigation, new windows, webviews and permission requests denied.
 * - Every IPC channel has an argument validator (core/validate.js)
 *   and only answers the app's own window.
 * - Package work uses fixed command allowlists with argument arrays;
 *   elevation is pkexec/polkit only — the password is never seen.
 * - No telemetry, no accounts, no network calls of our own. The only
 *   network traffic is apt/Flatpak/Mint-update at the user's press.
 */
const {
  app, BrowserWindow, ipcMain, dialog, shell, clipboard, session,
} = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const safety = require('./core/safety');
const storage = require('./core/storage');
const trash = require('./core/trash');
const locations = require('./core/locations');
const updates = require('./core/updates');
const appsCore = require('./core/apps');
// Catalog (90 entries) and command guide (200 entries) load lazily on
// first open, not at startup — cold start stays light.
let catalogData = null;
let commandsData = null;
function loadCatalog() {
  if (!catalogData) catalogData = require('./core/catalog');
  return catalogData;
}
function loadCommands() {
  if (!commandsData) commandsData = require('./core/commands');
  return commandsData;
}
const LANG_CODES = ['bn', 'en', 'zh', 'hi', 'es', 'ar', 'fr', 'pt', 'ru',
  'ur', 'id', 'de'];
const langDataCache = new Map();
function loadLangData(code) {
  if (!LANG_CODES.includes(code) || code === 'bn' || code === 'en') return null;
  if (!langDataCache.has(code)) {
    try {
      langDataCache.set(code, require('./core/lang-data/' + code));
    } catch { langDataCache.set(code, null); }
  }
  return langDataCache.get(code);
}
function localizedCatalog(code) {
  const { CATEGORIES, CATALOG } = loadCatalog();
  if (code === 'en') {
    return {
      categories: CATEGORIES.map((c) => ({ ...c, label: c.labelEn || c.label })),
      entries: CATALOG.map((e) => ({
        ...e, description: e.descriptionEn || e.description,
        note: e.noteEn || e.note,
      })),
    };
  }
  const pack = loadLangData(code);
  if (!pack) return { categories: CATEGORIES, entries: CATALOG };
  return {
    categories: CATEGORIES.map((c) => ({
      ...c, label: pack.catalogCategories[c.id] || c.label,
    })),
    entries: CATALOG.map((e) => {
      const t = pack.catalog[e.id] || {};
      return { ...e, description: t.description || e.description,
        note: t.note || e.note };
    }),
  };
}
function localizedCommands(code) {
  const { CATEGORIES, COMMANDS } = loadCommands();
  if (code === 'en') {
    return {
      categories: CATEGORIES.map((c) => ({ ...c, label: c.labelEn || c.label })),
      commands: COMMANDS.map((e) => ({
        ...e, meaning: e.meaningEn || e.meaning,
        warning: e.warningEn || e.warning,
      })),
    };
  }
  const pack = loadLangData(code);
  if (!pack) return { categories: CATEGORIES, commands: COMMANDS };
  return {
    categories: CATEGORIES.map((c) => ({
      ...c, label: pack.commandCategories[c.id] || c.label,
    })),
    commands: COMMANDS.map((e) => {
      const t = pack.commands[e.command] || {};
      return { ...e, meaning: t.meaning || e.meaning,
        warning: t.warning || e.warning };
    }),
  };
}
const hiddenCore = require('./core/hidden');
const platformCore = require('./core/platform');
const validate = require('./core/validate');
const { createWatcher } = require('./core/watcher');
const { createStore } = require('./core/store');

const APP_TITLE = 'MintKeeper — Your computer, cared for.';
const PLATFORM = platformCore.normalizePlatform(process.platform);
const PLATFORM_INFO = platformCore.platformInfo(PLATFORM, {
  hasMintupdate: PLATFORM === 'linux' && Boolean(updates.detectMintupdate()),
});
const PROCESS_STARTED_AT = Date.now();

let mainWindow = null;
let store = null;
let liveWatcher = null;
let storagePollTimer = null;
let lastFreeBytes = null;
// One package operation at a time (install/uninstall/system update).
let packageBusy = false;

// Paths the user explicitly picked in this session (partial delete).
// The renderer only ever sends ids back; real paths stay here.
const pickedItems = new Map();
let pickCounter = 0;

// Last installed-apps scan, keyed by item key. Uninstall requests are
// resolved from this cache only — the renderer cannot invent a
// package name for the main process to remove.
let installedCache = new Map();
let installedCacheAt = 0;

function guardOpts() {
  return {
    home: os.homedir(),
    appDirs: [app.getPath('userData'), app.getAppPath(), process.execPath],
    trashFn: (p) => shell.trashItem(p),
    platform: PLATFORM,
    env: process.env,
  };
}

function trashDirs() {
  return trash.trashDirs(os.homedir(), process.env);
}

/* ---------- activity log ---------- */
async function logReport(actionLabel, mode, report) {
  if (!report.deleted.length && !report.failed.length) return;
  await store.appendLog({
    time: new Date().toISOString(),
    action: actionLabel,
    mode,
    deletedCount: report.deleted.length,
    failedCount: report.failed.length,
    freedSize: report.freedSize,
    movedSize: report.movedSize,
    items: report.deleted.slice(0, 500).map((d) => d.path),
  });
}

async function logSimple(actionLabel, mode, ok, itemLabel) {
  await store.appendLog({
    time: new Date().toISOString(),
    action: actionLabel,
    mode,
    deletedCount: ok ? 1 : 0,
    failedCount: ok ? 0 : 1,
    freedSize: 0,
    movedSize: 0,
    items: itemLabel ? [itemLabel] : [],
  });
}

/**
 * Remember Trash deletions so the restore page can list them.
 * The trashName is resolved immediately, while the entries are fresh,
 * so later matching never has to guess between same-name items.
 */
async function recordTrashDeletions(actionLabel, report) {
  if (!report.deleted.length) return;
  const now = new Date().toISOString();
  const records = report.deleted.map((d) => ({
    id: crypto.randomUUID(),
    originalPath: d.path,
    name: path.basename(d.path) || d.path,
    size: d.size,
    itemCount: d.itemCount,
    deletedAt: now,
    action: actionLabel,
    trashName: null,
  }));
  try {
    // Only Linux has the freedesktop Trash layout to match against.
    // On Windows/macOS the record alone is kept, and the restore
    // page honestly points at the Recycle Bin/Trash itself.
    if (!PLATFORM_INFO.canRestoreInApp) throw new Error('no trash layout');
    const entries = await trash.listTrashEntries(trashDirs());
    const existing = await store.readTrashRecords();
    const claimed = new Set(existing.map((r) => r.trashName).filter(Boolean));
    for (const record of records) {
      const entry = trash.findEntryForRecord(record, entries, claimed);
      if (entry) {
        record.trashName = entry.trashName;
        claimed.add(entry.trashName);
      }
    }
  } catch {
    // Records still work without trashName; matching falls back to
    // original path + deletion time.
  }
  await store.addTrashRecords(records);
}

/** Run a deletion, then log it and remember Trash items for restore. */
async function deleteAndRecord(actionLabel, targets, mode) {
  const report = await safety.deleteTargets(targets, mode, guardOpts());
  if (mode === 'trash') await recordTrashDeletions(actionLabel, report);
  await logReport(actionLabel, mode, report);
  return report;
}

/* ---------- scanning helpers ---------- */
/** Map with bounded concurrency: fast, but never saturates disk/CPU. */
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor;
      cursor += 1;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from(
    { length: Math.min(limit, items.length) || 1 }, () => worker()));
  return out;
}

async function scanChildren(dir) {
  const children = await safety.listChildren(dir);
  const scans = await mapLimit(children, 4, (child) => safety.scanPath(child));
  let size = 0;
  let itemCount = 0;
  for (const s of scans) {
    size += s.size;
    itemCount += s.itemCount;
  }
  return { childCount: children.length, itemCount, size, exists: fs.existsSync(dir) };
}

/* ---------- restore page data ---------- */
async function restoreItems() {
  const records = await store.readTrashRecords();
  if (!PLATFORM_INFO.canRestoreInApp) {
    // Windows/macOS: items are in the Recycle Bin/Trash; the app
    // tracks what it sent there but cannot restore them itself.
    return records.map((record) => ({
      id: record.id,
      name: record.name,
      originalPath: record.originalPath,
      size: record.size,
      itemCount: record.itemCount,
      deletedAt: record.deletedAt,
      action: record.action,
      available: false,
      inSystemTrash: true,
      isDirectory: false,
    }));
  }
  const entries = await trash.listTrashEntries(trashDirs());
  const matched = trash.matchRecords(records, entries);
  const items = [];
  for (const { record, entry, available } of matched) {
    let isDirectory = false;
    if (available) {
      try {
        const st = await fs.promises.lstat(entry.filesPath);
        isDirectory = st.isDirectory() && !st.isSymbolicLink();
      } catch {
        // Keep the record's own information.
      }
    }
    items.push({
      id: record.id,
      name: record.name,
      originalPath: record.originalPath,
      size: record.size,
      itemCount: record.itemCount,
      deletedAt: record.deletedAt,
      action: record.action,
      available,
      isDirectory,
    });
  }
  return items;
}

/** Find the live Trash entry for one record id, or null. */
async function entryForRecord(id) {
  const records = await store.readTrashRecords();
  const record = records.find((r) => r.id === id);
  if (!record) return { record: null, entry: null };
  const entries = await trash.listTrashEntries(trashDirs());
  const matched = trash.matchRecords(records, entries);
  const found = matched.find((m) => m.record.id === id);
  return { record, entry: found && found.available ? found.entry : null };
}

/* ---------- installed apps ---------- */
// Verification fixture (release screenshots on a machine without a
// real Mint desktop): SOHAJ_DEMO=1 serves a fixed app list.
// Never reachable from the renderer.
function demoInstalledApps() {
  const GB = 1024 ** 3;
  const MB = 1024 ** 2;
  const mk = (name, packageName, source, version, sizeBytes, isGui, essential) => {
    const item = {
      key: source + ':' + packageName, name, packageName, source, version,
      sizeBytes, section: '', essential: Boolean(essential), priority: '',
      isGui, iconName: '', protected: false, protectedReason: null,
    };
    if (source === 'apt') {
      const check = appsCore.checkPackageProtected(item);
      item.protected = check.protected;
      item.protectedReason = check.reason;
    }
    return item;
  };
  const items = [
    mk('Android Studio', 'com.google.AndroidStudio', 'flatpak', '2024.2', 2.9 * GB, true),
    mk('LibreOffice', 'libreoffice', 'apt', '24.2.7', 1.4 * GB, true),
    mk('Visual Studio Code', 'com.visualstudio.code', 'flatpak', '1.96', 890 * MB, true),
    mk('Blender', 'blender', 'apt', '4.0.2', 780 * MB, true),
    mk('Firefox', 'firefox', 'apt', '133.0', 310 * MB, true),
    mk('GIMP', 'gimp', 'apt', '2.10.36', 290 * MB, true),
    mk('VLC', 'vlc', 'apt', '3.0.20', 120 * MB, true),
    mk('Git', 'git', 'apt', '2.43.0', 45 * MB, false),
    mk('Cinnamon', 'cinnamon', 'apt', '6.4.6', 38 * MB, false),
    mk('systemd', 'systemd', 'apt', '255.4', 16 * MB, false, true),
    mk('হিসাব নিকাশ', 'hishab-nikash', 'apt', '1.4.8', 12 * MB, true),
  ];
  return {
    ok: true, items,
    guiCount: items.filter((i) => i.isGui).length,
    totalCount: items.length,
    totalSize: items.reduce((s, i) => s + i.sizeBytes, 0),
    hasFlatpak: true, hasSnap: false,
  };
}


/** Demo hidden-files fixture for screenshots (SOHAJ_DEMO=1 only). */
function demoHidden() {
  const GB = 1024 ** 3; const MB = 1024 ** 2;
  const mk = (rel, category, size, label, description, extra) => ({
    id: hiddenCore.idForRel(rel), rel, name: rel.split('/').pop(),
    path: '/home/user/' + rel, category, size, itemCount: 1200,
    isDirectory: true, clearContents: category === 'safe',
    container: false, icon: 'folder', label, description,
    protectedReason: category === 'protected' ? description : null,
    ...(extra || {}),
  });
  const entries = [
    mk('.cache', 'safe', 2.4 * GB, 'সব অ্যাপের ক্যাশ (.cache)', 'নানা অ্যাপের অস্থায়ী ক্যাশ। মুছলে অ্যাপগুলো দরকারমতো আবার বানিয়ে নেবে।'),
    mk('.mozilla', 'caution', 1.1 * GB, 'Firefox-এর প্রোফাইল (.mozilla)', 'Firefox-এর বুকমার্ক, ইতিহাস, সেটিং আর সংরক্ষিত লগইন এখানে থাকে।'),
    mk('.var/app/com.google.AndroidStudio', 'caution', 980 * MB, '.var/app/com.google.AndroidStudio', 'কোনো অ্যাপের সেটিং/ডেটা হতে পারে। মুছলে সেই অ্যাপের সেটিং বা লগইন যেতে পারে।'),
    mk('.config/google-chrome', 'caution', 760 * MB, '.config/google-chrome', 'কোনো অ্যাপের সেটিং/ডেটা হতে পারে। মুছলে সেই অ্যাপের সেটিং বা লগইন যেতে পারে।'),
    mk('.npm/_cacache', 'safe', 540 * MB, 'npm ডাউনলোড ক্যাশ', 'Node.js প্যাকেজের ডাউনলোড ক্যাশ। মুছলে দরকারে আবার ডাউনলোড হবে।'),
    mk('.local/share/Trash', 'safe', 320 * MB, 'Trash (মুছে ফেলা ফাইল)', 'Trash-এ ফেলে রাখা ফাইল। এখান থেকে পরিষ্কার করলে আর ফেরত আনা যাবে না।'),
    mk('.ssh', 'protected', 48 * 1024, '.ssh', 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — মুছলে অ্যাকাউন্টে ঢোকা বন্ধ হয়ে যেতে পারে।'),
    mk('.local/share/keyrings', 'protected', 96 * 1024, '.local/share/keyrings', 'এখানে চাবি/পাসওয়ার্ডের মতো গোপন জিনিস থাকে — মুছলে অ্যাকাউন্টে ঢোকা বন্ধ হয়ে যেতে পারে।'),
    mk('.config', 'protected', 1.6 * GB, 'সব অ্যাপের সেটিং (.config)', 'প্রায় সব অ্যাপের সেটিং এখানে থাকে। পুরোটা মোছা যাবে না।', { container: true }),
    mk('.some-old-tool', 'unknown', 210 * MB, '.some-old-tool', 'এটা কীসের, অ্যাপ নিশ্চিত নয়। নিশ্চিত না হলে রেখে দাও।'),
  ].sort((a, b) => b.size - a.size);
  const counted = entries.filter((e) => !e.container);
  const sum = (list) => list.reduce((t, e) => t + e.size, 0);
  return {
    entries,
    totalSize: sum(counted),
    safeSize: sum(counted.filter((e) => e.category === 'safe')),
    cautionSize: sum(counted.filter((e) => e.category === 'caution')),
    protectedSize: sum(counted.filter((e) => e.category === 'protected')),
    unknownSize: sum(counted.filter((e) => e.category === 'unknown')),
    scannedAt: new Date().toISOString(),
  };
}

/** Demo update-check fixture for screenshots (SOHAJ_DEMO=1 only). */
function demoUpdateCheck() {
  const names = ['firefox', 'linux-image-6.8.0-51', 'libreoffice-core', 'cinnamon',
    'mintupdate', 'python3.12', 'openssl', 'mesa-utils', 'thunderbird', 'vlc',
    'gimp', 'git', 'curl', 'libssl3', 'systemd', 'network-manager', 'xorg', 'nemo'];
  const list = names.map((name, i) => ({
    type: name.startsWith('linux-') ? 'kernel' : (i % 5 === 0 ? 'security' : 'package'),
    name, newVersion: '2.' + (i + 1) + '.0', currentVersion: '2.' + i + '.0',
  }));
  const downloadSize = 420 * 1000 * 1000;
  return {
    ok: true, tool: 'mint', updates: list, count: list.length,
    downloadSize,
    estimate: updates.estimateUpdate({ count: list.length, downloadSize }),
    heldBack: [], checkedAt: new Date().toISOString(),
    refreshError: null, error: null,
    reboot: { required: false, packages: [] },
  };
}

async function refreshInstalledCache() {
  const result = process.env.SOHAJ_DEMO === '1'
    ? demoInstalledApps()
    : await appsCore.listInstalledAppsForPlatform(PLATFORM, {
      home: os.homedir(), env: process.env,
    });
  installedCache = new Map(result.items.map((i) => [i.key, i]));
  installedCacheAt = Date.now();
  return result;
}

async function installedItemsCached() {
  if (!installedCache.size || Date.now() - installedCacheAt > 60 * 1000) {
    await refreshInstalledCache();
  }
  return Array.from(installedCache.values());
}

function packageLogSender(event, channel) {
  return (line) => {
    if (!event.sender.isDestroyed()) event.sender.send(channel, line);
  };
}

/* ---------- real-time updates ---------- */
function sendLiveChanged(areas) {
  if (mainWindow && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('live:changed', { areas });
  }
}

function startLiveWatching() {
  const home = os.homedir();
  const dirs = [];
  for (const folder of locations.personalFolders(home, (key) => app.getPath(key), PLATFORM)) {
    dirs.push({ id: 'personal', dir: folder.dir });
  }
  if (PLATFORM_INFO.canRestoreInApp) {
    const td = trashDirs();
    dirs.push({ id: 'restore', dir: td.filesDir });
    dirs.push({ id: 'restore', dir: td.infoDir });
  } else if (PLATFORM === 'darwin') {
    dirs.push({ id: 'restore', dir: path.join(home, '.Trash') });
  }
  for (const junk of locations.junkLocations(home, process.env, PLATFORM)) {
    dirs.push({ id: 'junk', dir: junk.dir });
  }
  // App data: top level of home plus the busy containers per OS.
  dirs.push({ id: 'hidden', dir: home });
  for (const rel of platformCore.hiddenWatchRelDirs(PLATFORM)) {
    dirs.push({ id: 'hidden', dir: path.join(home, ...rel.split('/')) });
  }
  liveWatcher = createWatcher({
    dirs,
    debounceMs: 450,
    pollMs: 20000,
    onChange: (areas) => sendLiveChanged(areas),
  });

  // Free space can change without touching watched folders (another
  // app writing elsewhere): poll statfs slowly and report changes.
  storagePollTimer = setInterval(async () => {
    if (mainWindow && (!mainWindow.isVisible() || mainWindow.isMinimized())) return;
    try {
      const s = await storage.getStorage(home);
      if (lastFreeBytes !== null && Math.abs(s.free - lastFreeBytes) > 1024 * 1024) {
        sendLiveChanged(['storage']);
      }
      lastFreeBytes = s.free;
    } catch {
      // Ignore; the card keeps its last honest numbers.
    }
  }, 30000);
  if (storagePollTimer.unref) storagePollTimer.unref();
}

/* ---------- IPC (validated, own-window only) ---------- */
const isAppKey = (v) => typeof v === 'string' && v.length <= 260 &&
  (/^(apt|flatpak|snap):[A-Za-z0-9][A-Za-z0-9._+-]*$/.test(v) ||
   /^(mac|win):\d{1,6}$/.test(v));
const optionalWord = (v) => v === undefined || validate.isShortText(v, 32);
const optionalBool = (v) => v === undefined || validate.isBoolean(v);

function handle(channel, validator, fn) {
  ipcMain.handle(channel, async (event, payload) => {
    if (!mainWindow || event.sender !== mainWindow.webContents) {
      return { error: 'অনুমতি নেই।' };
    }
    const frameUrl = event.senderFrame ? event.senderFrame.url : '';
    if (frameUrl && !frameUrl.startsWith('file://')) {
      return { error: 'অনুমতি নেই।' };
    }
    if (validator) {
      const result = validator(payload);
      if (!result.ok) return { error: result.error };
    }
    return fn(event, payload);
  });
}

const noArgs = (payload) => (payload === undefined
  ? { ok: true }
  : { ok: false, error: 'তথ্যের ধরন ঠিক নেই।' });
const payloadSpec = (spec) => (payload) => validate.validatePayload(payload, spec);
const idArg = (payload) => (validate.isId(payload)
  ? { ok: true }
  : { ok: false, error: 'তথ্য ঠিকমতো পাঠানো হয়নি।' });

function registerIpc() {
  handle('app:info', noArgs, () => ({
    home: os.homedir(),
    version: app.getVersion(),
    name: 'MintKeeper',
    platform: PLATFORM_INFO.platform,
    osName: PLATFORM_INFO.osName,
    trashName: PLATFORM_INFO.trashName,
    canRestoreInApp: PLATFORM_INFO.canRestoreInApp,
    canSystemUpdate: PLATFORM_INFO.canSystemUpdate,
    canInstallCatalog: PLATFORM_INFO.canInstallCatalog,
    canUninstallInApp: PLATFORM_INFO.canUninstallInApp,
    updateMode: PLATFORM_INFO.updateMode,
    views: PLATFORM_INFO.views,
  }));

  handle('storage:get', noArgs, async () => {
    try {
      const s = await storage.getStorage(os.homedir());
      lastFreeBytes = s.free;
      return s;
    } catch {
      return null;
    }
  });

  handle('clipboard:copy', payloadSpec({
    text: (v) => validate.isShortText(v, 500),
  }), (_e, payload) => {
    clipboard.writeText(payload.text);
    return { ok: true };
  });

  /* ----- হালকা পরিষ্কার (light clean) ----- */
  handle('junk:scan', noArgs, async () => {
    const cats = locations.junkLocations(os.homedir(), process.env, PLATFORM);
    return mapLimit(cats, 4, async (cat) => ({
      id: cat.id, label: cat.label, description: cat.description,
      icon: cat.icon, dir: cat.dir, ...(await scanChildren(cat.dir)),
    }));
  });

  handle('junk:clean',
    (payload) => (validate.isIdArray(payload, 50)
      ? { ok: true }
      : { ok: false, error: 'তথ্য ঠিকমতো পাঠানো হয়নি।' }),
    async (_e, ids) => {
      const cats = locations.junkLocations(os.homedir(), process.env, PLATFORM)
        .filter((c) => ids.includes(c.id));
      const targets = [];
      for (const cat of cats) {
        targets.push(...await safety.listChildren(cat.dir));
        if (cat.alsoCleanDir) targets.push(...await safety.listChildren(cat.alsoCleanDir));
      }
      return deleteAndRecord('হালকা পরিষ্কার', targets, 'permanent');
    });

  /* ----- আংশিক মুছে ফেলা (partial delete) ----- */
  handle('pick:items',
    (payload) => (validate.isEnum(payload, ['files', 'folders'])
      ? { ok: true }
      : { ok: false, error: 'তথ্য ঠিকমতো পাঠানো হয়নি।' }),
    async (_e, kind) => {
      const properties = kind === 'folders'
        ? ['openDirectory', 'multiSelections']
        : ['openFile', 'multiSelections'];
      const res = await dialog.showOpenDialog(mainWindow, {
        title: kind === 'folders' ? 'মুছার ফোল্ডার বাছো' : 'মুছার ফাইল বাছো',
        properties,
      });
      if (res.canceled) return [];
      const out = [];
      for (const p of res.filePaths) {
        const id = 'pick-' + (++pickCounter);
        pickedItems.set(id, p);
        const scan = await safety.scanPath(p);
        const check = safety.checkProtected(p, guardOpts());
        out.push({
          id, path: p, name: path.basename(p) || p,
          isDirectory: scan.isDirectory, itemCount: scan.itemCount,
          size: scan.size, exists: scan.exists,
          protectedReason: check.protected ? check.reason : null,
        });
      }
      return out;
    });

  handle('pick:delete', payloadSpec({
    ids: (v) => validate.isIdArray(v, 1000),
    mode: (v) => validate.isEnum(v, ['trash', 'permanent']),
    confirmWord: optionalWord,
  }), async (_e, payload) => {
    const { ids, mode, confirmWord } = payload;
    if (mode === 'permanent' && confirmWord !== safety.CONFIRM_WORD) {
      return { error: 'নিশ্চিত করতে “' + safety.CONFIRM_WORD + '” লিখতে হবে।' };
    }
    const targets = [];
    for (const id of ids) {
      if (pickedItems.has(id)) targets.push(pickedItems.get(id));
    }
    if (!targets.length) return { error: 'মুছার জন্য কিছু বাছা হয়নি।' };
    const report = await deleteAndRecord('আংশিক মুছে ফেলা', targets, mode);
    for (const d of report.deleted) {
      for (const [id, p] of pickedItems) if (p === d.path) pickedItems.delete(id);
    }
    return report;
  });

  /* ----- সব ব্যক্তিগত ডেটা (personal data, main page) ----- */
  handle('personal:scan', noArgs, async () => {
    const defs = locations.personalFolders(os.homedir(), (key) => app.getPath(key), PLATFORM);
    const folders = await mapLimit(defs, 3, async (f) => ({
      id: f.id, label: f.label, icon: f.icon, dir: f.dir,
      ...(await scanChildren(f.dir)),
    }));
    return { folders };
  });

  handle('personal:delete', payloadSpec({
    folderIds: (v) => validate.isIdArray(v, 20),
    mode: (v) => validate.isEnum(v, ['trash', 'permanent']),
    confirmWord: optionalWord,
    backupConfirmed: optionalBool,
  }), async (_e, payload) => {
    const { folderIds, mode, confirmWord, backupConfirmed } = payload;
    const folders = locations.personalFolders(os.homedir(), (key) => app.getPath(key), PLATFORM)
      .filter((f) => folderIds.includes(f.id));
    if (!folders.length) return { error: 'কোনো ফোল্ডার বাছা হয়নি।' };
    if (folders.some((f) => path.resolve(f.dir) === path.resolve(os.homedir()))) {
      return { error: 'হোম ফোল্ডার নিজে খালি করা যাবে না।' };
    }
    if (mode === 'permanent') {
      if (confirmWord !== safety.CONFIRM_WORD) {
        return { error: 'নিশ্চিত করতে “' + safety.CONFIRM_WORD + '” লিখতে হবে।' };
      }
      if (backupConfirmed !== true) {
        return { error: 'ব্যাকআপের চেকলিস্টে টিক না দিলে স্থায়ীভাবে মোছা যাবে না।' };
      }
    }
    const targets = [];
    for (const f of folders) {
      // Delete the contents, keep the folder itself. Linux Mint,
      // installed apps and browser data are never touched here.
      targets.push(...await safety.listChildren(f.dir));
    }
    return deleteAndRecord('সব ব্যক্তিগত ডেটা', targets, mode);
  });

  /* ----- ফেরত আনা (restore from Trash) ----- */
  handle('restore:list', noArgs, () => restoreItems());

  const restoreUnavailable = () => ({
    error: PLATFORM === 'win32'
      ? 'এই অ্যাপ থেকে সরাসরি ফেরত আনা যায় না। জিনিসটা Recycle Bin-এ আছে — সেখান থেকে ফেরত আনো।'
      : 'এই অ্যাপ থেকে সরাসরি ফেরত আনা যায় না। জিনিসটা Trash-এ আছে — সেখান থেকে ফেরত আনো।',
  });

  handle('restore:item', idArg, async (_e, id) => {
    if (!PLATFORM_INFO.canRestoreInApp) return restoreUnavailable();
    const { record, entry } = await entryForRecord(id);
    if (!record) return { error: 'এই জিনিসটা তালিকায় আর নেই।' };
    if (!entry) return { error: 'Trash-এ এই জিনিসটা আর নেই, ফেরত আনা যাবে না।' };
    try {
      const result = await trash.restoreEntry(entry, guardOpts());
      await store.removeTrashRecord(id);
      await logSimple('ফেরত আনা', 'restore', true, result.restoredPath);
      return { ok: true, name: record.name, ...result };
    } catch (e) {
      return { error: e.message || safety.friendlyError(e) };
    }
  });

  handle('restore:all', noArgs, async () => {
    if (!PLATFORM_INFO.canRestoreInApp) return { restored: [], failed: [] };
    const items = await restoreItems();
    const restored = [];
    const failed = [];
    for (const item of items.filter((i) => i.available)) {
      const { entry } = await entryForRecord(item.id);
      if (!entry) {
        failed.push({ name: item.name, reason: 'Trash-এ আর নেই।' });
        continue;
      }
      try {
        const result = await trash.restoreEntry(entry, guardOpts());
        await store.removeTrashRecord(item.id);
        restored.push({ name: item.name, ...result });
      } catch (e) {
        failed.push({ name: item.name, reason: e.message || safety.friendlyError(e) });
      }
    }
    if (restored.length) {
      await store.appendLog({
        time: new Date().toISOString(),
        action: 'সব ফেরত আনা',
        mode: 'restore',
        deletedCount: restored.length,
        failedCount: failed.length,
        freedSize: 0,
        movedSize: 0,
        items: restored.map((r) => r.restoredPath),
      });
    }
    return { restored, failed };
  });

  handle('restore:permanent', idArg, async (_e, id) => {
    if (!PLATFORM_INFO.canRestoreInApp) return restoreUnavailable();
    const { record, entry } = await entryForRecord(id);
    if (!record) return { error: 'এই জিনিসটা তালিকায় আর নেই।' };
    if (!entry) return { error: 'Trash-এ এই জিনিসটা আর নেই।' };
    try {
      await trash.permanentlyDeleteEntry(entry);
      await store.removeTrashRecord(id);
      await store.appendLog({
        time: new Date().toISOString(),
        action: 'Trash থেকে স্থায়ীভাবে মোছা',
        mode: 'permanent',
        deletedCount: 1,
        failedCount: 0,
        freedSize: record.size,
        movedSize: 0,
        items: [record.originalPath],
      });
      return { ok: true, name: record.name, freedSize: record.size };
    } catch (e) {
      return { error: safety.friendlyError(e) };
    }
  });

  handle('restore:permanentAll', payloadSpec({
    confirmWord: (v) => validate.isShortText(v, 32),
  }), async (_e, payload) => {
    if (!PLATFORM_INFO.canRestoreInApp) return restoreUnavailable();
    if (payload.confirmWord !== safety.CONFIRM_WORD) {
      return { error: 'নিশ্চিত করতে “' + safety.CONFIRM_WORD + '” লিখতে হবে।' };
    }
    const items = await restoreItems();
    let deletedCount = 0;
    let freedSize = 0;
    const failed = [];
    for (const item of items.filter((i) => i.available)) {
      const { entry } = await entryForRecord(item.id);
      if (!entry) continue;
      try {
        await trash.permanentlyDeleteEntry(entry);
        await store.removeTrashRecord(item.id);
        deletedCount += 1;
        freedSize += item.size || 0;
      } catch (e) {
        failed.push({ name: item.name, reason: safety.friendlyError(e) });
      }
    }
    if (deletedCount) {
      await store.appendLog({
        time: new Date().toISOString(),
        action: 'Trash-এর সব স্থায়ীভাবে মোছা',
        mode: 'permanent',
        deletedCount,
        failedCount: failed.length,
        freedSize,
        movedSize: 0,
        items: [],
      });
    }
    return { ok: true, deletedCount, freedSize, failed };
  });

  handle('restore:forget', idArg, async (_e, id) => {
    await store.removeTrashRecord(id);
    return { ok: true };
  });

  handle('restore:clearUnavailable', noArgs, async () => {
    // Off Linux every record looks "unavailable" to the app, but the
    // items may still sit in the Recycle Bin/Trash — never bulk-clear.
    if (!PLATFORM_INFO.canRestoreInApp) return { ok: true, removed: 0 };
    const items = await restoreItems();
    const goneIds = new Set(items.filter((i) => !i.available).map((i) => i.id));
    const records = await store.readTrashRecords();
    await store.writeTrashRecords(records.filter((r) => !goneIds.has(r.id)));
    return { ok: true, removed: goneIds.size };
  });

  /* ----- অ্যাপ: বসানো অ্যাপ ও নতুন অ্যাপ বসাও ----- */
  handle('apps:list', noArgs, async () => refreshInstalledCache());

  const linuxOnlyAppAction = () => ({
    ok: false,
    error: { kind: 'unsupported', message: 'এই কাজটা শুধু Linux-এ করা যায়।' },
  });

  handle('catalog:list', payloadSpec({
    lang: (v) => LANG_CODES.includes(v),
  }), async (_e, payload) => {
    if (!PLATFORM_INFO.canInstallCatalog) return { categories: [], entries: [] };
    const installed = await installedItemsCached();
    const localized = localizedCatalog(payload.lang);
    return {
      categories: localized.categories,
      entries: appsCore.annotateCatalog(localized.entries, installed),
    };
  });

  handle('apps:simulateUninstall', payloadSpec({ key: isAppKey }),
    async (_e, payload) => {
      if (!PLATFORM_INFO.canUninstallInApp) return linuxOnlyAppAction();
      const item = installedCache.get(payload.key);
      if (!item) return { ok: false, error: { message: 'তালিকাটা পুরনো হয়ে গেছে। আবার খুঁজে দেখো।' } };
      if (item.protected) {
        return { ok: false, error: { kind: 'protected', message: item.protectedReason } };
      }
      return appsCore.simulateAppAction('uninstall', item, {});
    });

  handle('catalog:simulateInstall', payloadSpec({ id: validate.isId }),
    async (_e, payload) => {
      if (!PLATFORM_INFO.canInstallCatalog) return linuxOnlyAppAction();
      const entry = loadCatalog().CATALOG.find((c) => c.id === payload.id);
      if (!entry) return { ok: false, error: { message: 'এই অ্যাপটা তালিকায় নেই।' } };
      return appsCore.simulateAppAction('install',
        { source: entry.source, packageName: entry.package, name: entry.name }, {});
    });

  handle('catalog:install', payloadSpec({ id: validate.isId }),
    async (event, payload) => {
      if (!PLATFORM_INFO.canInstallCatalog) return linuxOnlyAppAction();
      const entry = loadCatalog().CATALOG.find((c) => c.id === payload.id);
      if (!entry) return { ok: false, error: { message: 'এই অ্যাপটা তালিকায় নেই।' } };
      if (packageBusy) {
        return { ok: false, error: { message: 'আরেকটা বসানো/সরানোর কাজ চলছে। শেষ হলে আবার চেষ্টা করো।' } };
      }
      packageBusy = true;
      try {
        const result = await appsCore.installApp(entry, {
          onLine: packageLogSender(event, 'apps:log'),
        });
        await logSimple('অ্যাপ বসানো: ' + entry.name, 'install', result.ok, entry.package);
        await refreshInstalledCache();
        sendLiveChanged(['apps', 'storage']);
        return { ...result, note: entry.note || null, name: entry.name };
      } finally {
        packageBusy = false;
      }
    });

  handle('apps:uninstall', payloadSpec({ key: isAppKey }),
    async (event, payload) => {
      if (!PLATFORM_INFO.canUninstallInApp) return linuxOnlyAppAction();
      const item = installedCache.get(payload.key);
      if (!item) return { ok: false, error: { message: 'তালিকাটা পুরনো হয়ে গেছে। আবার খুঁজে দেখো।' } };
      if (packageBusy) {
        return { ok: false, error: { message: 'আরেকটা বসানো/সরানোর কাজ চলছে। শেষ হলে আবার চেষ্টা করো।' } };
      }
      packageBusy = true;
      try {
        const result = await appsCore.uninstallApp(item, {
          onLine: packageLogSender(event, 'apps:log'),
        });
        await logSimple('অ্যাপ সরানো: ' + item.name, 'uninstall', result.ok, item.packageName);
        await refreshInstalledCache();
        sendLiveChanged(['apps', 'storage']);
        return { ...result, name: item.name };
      } finally {
        packageBusy = false;
      }
    });

  /* ----- সেটিং (theme) ----- */
  handle('settings:get', noArgs, async () => {
    const settings = await store.readSettings();
    return {
      theme: settings.theme === 'dark' ? 'dark' : 'light',
      lang: LANG_CODES.includes(settings.lang) ? settings.lang : 'bn',
    };
  });

  handle('settings:setTheme', payloadSpec({
    theme: (v) => validate.isEnum(v, ['light', 'dark']),
  }), async (_e, payload) => {
    const settings = await store.readSettings();
    settings.theme = payload.theme;
    await store.writeSettings(settings);
    return { ok: true, theme: payload.theme };
  });

  handle('settings:setLang', payloadSpec({
    lang: (v) => LANG_CODES.includes(v),
  }), async (_e, payload) => {
    const settings = await store.readSettings();
    settings.lang = payload.lang;
    await store.writeSettings(settings);
    return { ok: true, lang: payload.lang };
  });

  /* ----- লুকানো ফাইল (hidden files) ----- */
  // Cached scan paints instantly (even across launches); a forced
  // scan refreshes it behind the painted list.
  let hiddenCache = null;
  handle('hidden:scan', payloadSpec({ force: optionalBool }), async (_e, payload) => {
    if (process.env.SOHAJ_DEMO === '1') return demoHidden();
    if (!payload.force) {
      if (hiddenCache) return hiddenCache;
      const persisted = await store.readHiddenCache();
      if (persisted && (!persisted.platform || persisted.platform === PLATFORM)) {
        hiddenCache = persisted;
        return persisted;
      }
      return null;
    }
    const data = await hiddenCore.scanHidden(os.homedir(), PLATFORM);
    hiddenCache = data;
    await store.writeHiddenCache(data);
    return data;
  });

  handle('hidden:delete', payloadSpec({
    id: validate.isId,
    mode: (v) => validate.isEnum(v, ['trash', 'permanent']),
    confirmWord: optionalWord,
  }), async (_e, payload) => {
    const rel = hiddenCore.relForId(payload.id);
    const { category } = hiddenCore.classifyRel(rel || '', PLATFORM);
    if (category === 'protected') {
      // Refused here and again in core/hidden.js + safety.js.
      return { error: 'এটা সুরক্ষিত — এই অ্যাপ থেকে মোছা যাবে না।' };
    }
    if (category !== 'safe' && payload.mode === 'permanent' &&
        payload.confirmWord !== safety.CONFIRM_WORD) {
      return { error: 'নিশ্চিত করতে “' + safety.CONFIRM_WORD + '” লিখতে হবে।' };
    }
    const report = await hiddenCore.deleteHidden(payload.id, {
      ...guardOpts(), mode: payload.mode,
    });
    hiddenCache = null;
    if (report.error) return report;
    const mode = category === 'safe' ? 'permanent' : payload.mode;
    if (mode === 'trash') await recordTrashDeletions('লুকানো ফাইল', report);
    await logReport('লুকানো ফাইল: ' + (report.entry ? report.entry.label : ''), mode, report);
    sendLiveChanged(['hidden', 'restore', 'storage']);
    return report;
  });

  /* ----- কমান্ড শেখা (command reference, learning only) ----- */
  handle('commands:list', payloadSpec({
    lang: (v) => LANG_CODES.includes(v),
  }), (_e, payload) => localizedCommands(payload.lang));

  /* ----- Mint আপডেট (system updates) ----- */
  handle('updates:check', payloadSpec({ refresh: validate.isBoolean }),
    async (event, payload) => {
      if (!PLATFORM_INFO.canSystemUpdate) {
        return {
          ok: false, tool: 'managed', updates: [], count: 0,
          checkedAt: new Date().toISOString(), refreshError: null,
          estimate: null,
          error: { kind: 'managed', message: 'সিস্টেম আপডেট Windows/macOS নিজেই সামলায়।' },
          reboot: { required: false, packages: [] },
        };
      }
      return process.env.SOHAJ_DEMO === '1'
        ? demoUpdateCheck()
        : updates.checkUpdates({
          refresh: payload.refresh,
          onLine: packageLogSender(event, 'updates:log'),
        });
    });

  handle('updates:install', noArgs, async (event) => {
    if (!PLATFORM_INFO.canSystemUpdate) {
      return { ok: false, error: { kind: 'managed', message: 'সিস্টেম আপডেট Windows/macOS নিজেই সামলায়।' } };
    }
    if (packageBusy) {
      return { ok: false, error: { message: 'আরেকটা বসানো/সরানোর কাজ চলছে। শেষ হলে আবার চেষ্টা করো।' } };
    }
    packageBusy = true;
    try {
      const result = await updates.installUpdates({
        onLine: packageLogSender(event, 'updates:log'),
        onProgress: (progress) => {
          if (!event.sender.isDestroyed()) {
            event.sender.send('updates:progress', progress);
          }
        },
      });
      await logSimple(PLATFORM_INFO.updateMode === 'mint' ? 'Mint আপডেট' : 'সিস্টেম আপডেট',
        'update', result.ok, null);
      await refreshInstalledCache();
      sendLiveChanged(['apps', 'storage']);
      return result;
    } finally {
      packageBusy = false;
    }
  });

  handle('updates:restart', noArgs, async () => (PLATFORM_INFO.canSystemUpdate
    ? updates.restartLaptop({})
    : { ok: false }));

  /* ----- কাজের ইতিহাস (activity log) ----- */
  handle('log:list', noArgs, () => store.readLog());
  handle('log:clear', noArgs, async () => {
    await store.clearLog();
    return true;
  });
}

/* ---------- window ---------- */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1220,
    height: 850,
    minWidth: 940,
    minHeight: 640,
    title: APP_TITLE,
    backgroundColor: '#eef4f0',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
    },
  });

  // The app is a single local page: no navigation away, no new
  // windows, no external content, ever.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());

  // Idle cost near zero: pause watching while hidden/minimized.
  const pauseLive = () => { if (liveWatcher) liveWatcher.pause(); };
  const resumeLive = () => { if (liveWatcher) liveWatcher.resume(); };
  mainWindow.on('hide', pauseLive);
  mainWindow.on('minimize', pauseLive);
  mainWindow.on('show', resumeLive);
  mainWindow.on('restore', resumeLive);

  if (process.env.SOHAJ_PERF) {
    mainWindow.webContents.once('did-finish-load', () => {
      console.log('SOHAJ_PERF load-ms=' + (Date.now() - PROCESS_STARTED_AT));
    });
  }
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Verification hook (release screenshots, harmless in normal use):
  // SOHAJ_SCREENSHOT=/path/out.png captures the UI and quits;
  // SOHAJ_SCREENSHOT_VIEW=apps opens that page first;
  // SOHAJ_SCREENSHOT_TAB=catalog opens that apps tab.
  if (process.env.SOHAJ_SCREENSHOT) {
    mainWindow.webContents.once('did-finish-load', () => {
      const view = (process.env.SOHAJ_SCREENSHOT_VIEW || '').replace(/[^a-z]/g, '');
      const tab = (process.env.SOHAJ_SCREENSHOT_TAB || '').replace(/[^a-z]/g, '');
      const theme = (process.env.SOHAJ_SCREENSHOT_THEME || '').replace(/[^a-z]/g, '');
      const action = (process.env.SOHAJ_SCREENSHOT_ACTION || '').replace(/[^a-z]/g, '');
      const shotLang = (process.env.SOHAJ_SCREENSHOT_LANG || '').replace(/[^a-z]/g, '');
      const script = [
        theme === 'dark' ? 'setTimeout(() => document.querySelector("#themeToggle")?.click(), 600);' : '',
        view ? 'document.querySelector(\'[data-view="' + view + '"]\')?.click();' : '',
        tab ? 'setTimeout(() => document.querySelector(\'[data-apps-tab="' + tab + '"]\')?.click(), 1200);' : '',
        action === 'check'
          ? 'setTimeout(() => document.querySelector("#checkUpdatesBtn")?.click(), 900);' +
            'setTimeout(() => document.querySelector(".schedule-card")?.scrollIntoView(), 2600);'
          : '',
      ].join('');
      const run = async () => {
        if (shotLang) {
          await mainWindow.webContents.executeJavaScript(
            'if (localStorage.getItem("mintkeeper-lang") !== "' + shotLang + '") {' +
            'localStorage.setItem("mintkeeper-lang", "' + shotLang + '");' +
            'location.reload(); }');
          await new Promise((r) => setTimeout(r, 3000));
        }
        if (script) await mainWindow.webContents.executeJavaScript(script);
      };
      run().catch(() => {}).finally(() => {
        setTimeout(async () => {
          try {
            const image = await mainWindow.webContents.capturePage();
            fs.writeFileSync(process.env.SOHAJ_SCREENSHOT, image.toPNG());
          } catch (e) {
            console.error('screenshot failed', e);
          }
          app.quit();
        }, 4500);
      });
    });
  }
}

// Rename continuity: the app is MintKeeper now, but settings, history,
// trash records and the dark/light + language choices live in the old
// userData folder. Pin it explicitly so nothing is lost in the rename.
app.setPath('userData', path.join(app.getPath('appData'), 'Sohoj Clear'));

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    // Deny every web permission (camera, mic, notifications, …):
    // this app needs none of them.
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => {
      callback(false);
    });
    session.defaultSession.setPermissionCheckHandler(() => false);

    store = createStore(app.getPath('userData'));
    registerIpc();
    createWindow();
    startLiveWatching();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('before-quit', () => {
    if (liveWatcher) liveWatcher.close();
    if (storagePollTimer) clearInterval(storagePollTimer);
  });

  app.on('window-all-closed', () => {
    if (PLATFORM !== 'darwin') app.quit();
  });
}
