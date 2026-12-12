'use strict';
/**
 * সহজ ক্লিয়ার (Sohoj Clear) — Electron main process, Linux Mint only.
 *
 * The renderer is sandboxed and never touches the filesystem. It asks
 * for scans and deletions by id; every real path is built here from
 * allowlists (core/locations.js) or from the native file picker, and
 * every deletion is re-validated by core/safety.js before it happens.
 */
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const safety = require('./core/safety');
const storage = require('./core/storage');
const trash = require('./core/trash');
const locations = require('./core/locations');
const updates = require('./core/updates');
const { createStore } = require('./core/store');

let mainWindow = null;
let store = null;

// Paths the user explicitly picked in this session (partial delete).
// The renderer only ever sends ids back; real paths stay here.
const pickedItems = new Map();
let pickCounter = 0;

function guardOpts() {
  return {
    home: os.homedir(),
    appDirs: [app.getPath('userData'), app.getAppPath(), process.execPath],
    trashFn: (p) => shell.trashItem(p),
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
async function scanChildren(dir) {
  const children = await safety.listChildren(dir);
  let size = 0;
  let itemCount = 0;
  for (const child of children) {
    const s = await safety.scanPath(child);
    size += s.size;
    itemCount += s.itemCount;
  }
  return { childCount: children.length, itemCount, size, exists: fs.existsSync(dir) };
}

/* ---------- restore page data ---------- */
async function restoreItems() {
  const records = await store.readTrashRecords();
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

/* ---------- IPC ---------- */
function registerIpc() {
  ipcMain.handle('app:info', () => ({
    home: os.homedir(),
    version: app.getVersion(),
  }));

  ipcMain.handle('storage:get', async () => {
    try {
      return await storage.getStorage(os.homedir());
    } catch {
      return null;
    }
  });

  /* ----- হালকা পরিষ্কার (light clean) ----- */
  ipcMain.handle('junk:scan', async () => {
    const out = [];
    for (const cat of locations.junkLocations(os.homedir(), process.env)) {
      const s = await scanChildren(cat.dir);
      out.push({
        id: cat.id, label: cat.label, description: cat.description,
        icon: cat.icon, dir: cat.dir, ...s,
      });
    }
    return out;
  });

  ipcMain.handle('junk:clean', async (_e, ids) => {
    const cats = locations.junkLocations(os.homedir(), process.env)
      .filter((c) => Array.isArray(ids) && ids.includes(c.id));
    const targets = [];
    for (const cat of cats) {
      targets.push(...await safety.listChildren(cat.dir));
      if (cat.alsoCleanDir) targets.push(...await safety.listChildren(cat.alsoCleanDir));
    }
    return deleteAndRecord('হালকা পরিষ্কার', targets, 'permanent');
  });

  /* ----- আংশিক মুছে ফেলা (partial delete) ----- */
  ipcMain.handle('pick:items', async (_e, kind) => {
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

  ipcMain.handle('pick:delete', async (_e, payload) => {
    const { ids, mode, confirmWord } = payload || {};
    if (mode !== 'trash' && mode !== 'permanent') {
      return { error: 'মোছার ধরন ঠিক নেই।' };
    }
    if (mode === 'permanent' && confirmWord !== safety.CONFIRM_WORD) {
      return { error: 'নিশ্চিত করতে “' + safety.CONFIRM_WORD + '” লিখতে হবে।' };
    }
    const targets = [];
    for (const id of Array.isArray(ids) ? ids : []) {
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
  ipcMain.handle('personal:scan', async () => {
    const folders = [];
    const defs = locations.personalFolders(os.homedir(), (key) => app.getPath(key));
    for (const f of defs) {
      const s = await scanChildren(f.dir);
      folders.push({ id: f.id, label: f.label, icon: f.icon, dir: f.dir, ...s });
    }
    return { folders };
  });

  ipcMain.handle('personal:delete', async (_e, payload) => {
    const { folderIds, mode, confirmWord, backupConfirmed } = payload || {};
    if (mode !== 'trash' && mode !== 'permanent') {
      return { error: 'মোছার ধরন ঠিক নেই।' };
    }
    const folders = locations.personalFolders(os.homedir(), (key) => app.getPath(key))
      .filter((f) => Array.isArray(folderIds) && folderIds.includes(f.id));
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
  ipcMain.handle('restore:list', () => restoreItems());

  ipcMain.handle('restore:item', async (_e, id) => {
    const { record, entry } = await entryForRecord(id);
    if (!record) return { error: 'এই জিনিসটা তালিকায় আর নেই।' };
    if (!entry) return { error: 'Trash-এ এই জিনিসটা আর নেই, ফেরত আনা যাবে না।' };
    try {
      const result = await trash.restoreEntry(entry, guardOpts());
      await store.removeTrashRecord(id);
      await store.appendLog({
        time: new Date().toISOString(),
        action: 'ফেরত আনা',
        mode: 'restore',
        deletedCount: 1,
        failedCount: 0,
        freedSize: 0,
        movedSize: record.size,
        items: [result.restoredPath],
      });
      return { ok: true, name: record.name, ...result };
    } catch (e) {
      return { error: e.message || safety.friendlyError(e) };
    }
  });

  ipcMain.handle('restore:all', async () => {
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

  ipcMain.handle('restore:permanent', async (_e, id) => {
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

  ipcMain.handle('restore:permanentAll', async (_e, payload) => {
    const { confirmWord } = payload || {};
    if (confirmWord !== safety.CONFIRM_WORD) {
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

  /** Remove an unavailable item from the list (its Trash entry is gone). */
  ipcMain.handle('restore:forget', async (_e, id) => {
    await store.removeTrashRecord(id);
    return { ok: true };
  });

  ipcMain.handle('restore:clearUnavailable', async () => {
    const items = await restoreItems();
    const goneIds = new Set(items.filter((i) => !i.available).map((i) => i.id));
    const records = await store.readTrashRecords();
    await store.writeTrashRecords(records.filter((r) => !goneIds.has(r.id)));
    return { ok: true, removed: goneIds.size };
  });

  /* ----- Mint আপডেট (system updates) ----- */
  // The renderer can only trigger these fixed actions. Commands are
  // built in core/updates.js from an allowlist; elevation is pkexec's
  // graphical prompt, so the app never sees the password.
  function updateLogSender(event) {
    return (line) => {
      if (!event.sender.isDestroyed()) event.sender.send('updates:log', line);
    };
  }

  ipcMain.handle('updates:check', async (event, payload) => {
    const refresh = Boolean(payload && payload.refresh);
    return updates.checkUpdates({ refresh, onLine: updateLogSender(event) });
  });

  ipcMain.handle('updates:install', async (event) => {
    const result = await updates.installUpdates({ onLine: updateLogSender(event) });
    await store.appendLog({
      time: new Date().toISOString(),
      action: 'Mint আপডেট',
      mode: 'update',
      deletedCount: result.ok ? 1 : 0,
      failedCount: result.ok ? 0 : 1,
      freedSize: 0,
      movedSize: 0,
      items: [],
    });
    return result;
  });

  ipcMain.handle('updates:restart', async () => updates.restartLaptop({}));

  /* ----- কাজের ইতিহাস (activity log) ----- */
  ipcMain.handle('log:list', () => store.readLog());
  ipcMain.handle('log:clear', async () => {
    await store.clearLog();
    return true;
  });
}

/* ---------- window ---------- */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    title: 'সহজ ক্লিয়ার — Sohoj Clear',
    backgroundColor: '#eef4f0',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Verification hook (used for release screenshots, harmless in normal
  // use): SOHAJ_SCREENSHOT=/path/out.png captures the UI and quits;
  // SOHAJ_SCREENSHOT_VIEW=restore opens that page first.
  if (process.env.SOHAJ_SCREENSHOT) {
    mainWindow.webContents.once('did-finish-load', () => {
      const view = process.env.SOHAJ_SCREENSHOT_VIEW;
      const openView = view
        ? mainWindow.webContents.executeJavaScript(
          'document.querySelector(\'[data-view="' + view.replace(/[^a-z]/g, '') + '"]\')?.click()')
        : Promise.resolve();
      openView.finally(() => {
        setTimeout(async () => {
          try {
            const image = await mainWindow.webContents.capturePage();
            fs.writeFileSync(process.env.SOHAJ_SCREENSHOT, image.toPNG());
          } catch (e) {
            console.error('screenshot failed', e);
          }
          app.quit();
        }, 3000);
      });
    });
  }
}

app.whenReady().then(() => {
  store = createStore(app.getPath('userData'));
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
