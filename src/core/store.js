'use strict';
/**
 * Tiny JSON stores kept in the app's userData folder:
 *
 * - activity log   — what was cleaned/deleted, when, how much
 * - trash records  — items this app moved to Trash, so the restore
 *                    page can list and bring them back
 * - settings       — small preferences (dark/light theme)
 *
 * Everything stays on this computer. Nothing is sent anywhere.
 */
const fsp = require('node:fs/promises');
const path = require('node:path');

const MAX_LOG_ENTRIES = 200;
const MAX_TRASH_RECORDS = 1000;

async function readJsonArray(file) {
  try {
    const parsed = JSON.parse(await fsp.readFile(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJsonArray(file, items) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  await fsp.writeFile(file, JSON.stringify(items, null, 2), 'utf8');
}

function createStore(userDataDir) {
  const logFile = path.join(userDataDir, 'activity-log.json');
  const trashRecordsFile = path.join(userDataDir, 'trash-records.json');
  const settingsFile = path.join(userDataDir, 'settings.json');
  const hiddenCacheFile = path.join(userDataDir, 'hidden-cache.json');

  return {
    logFile,
    trashRecordsFile,

    async readLog() {
      return readJsonArray(logFile);
    },

    /** Newest first. Logging must never break a deletion report. */
    async appendLog(entry) {
      try {
        const log = await readJsonArray(logFile);
        log.unshift(entry);
        await writeJsonArray(logFile, log.slice(0, MAX_LOG_ENTRIES));
      } catch {
        // Intentionally ignored.
      }
    },

    async clearLog() {
      try {
        await fsp.rm(logFile, { force: true });
      } catch {
        // Already gone.
      }
    },

    async readTrashRecords() {
      return readJsonArray(trashRecordsFile);
    },

    async writeTrashRecords(records) {
      await writeJsonArray(trashRecordsFile, records.slice(0, MAX_TRASH_RECORDS));
    },

    /** Add records for a fresh batch of Trash deletions (newest first). */
    async addTrashRecords(newRecords) {
      if (!newRecords.length) return;
      const existing = await readJsonArray(trashRecordsFile);
      await writeJsonArray(
        trashRecordsFile,
        [...newRecords, ...existing].slice(0, MAX_TRASH_RECORDS),
      );
    },

    async readSettings() {
      try {
        const parsed = JSON.parse(await fsp.readFile(settingsFile, 'utf8'));
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    },

    async writeSettings(settings) {
      await fsp.mkdir(path.dirname(settingsFile), { recursive: true });
      await fsp.writeFile(settingsFile, JSON.stringify(settings, null, 2), 'utf8');
    },

    /** Last hidden-files scan, for instant paint; refreshed behind it. */
    async readHiddenCache() {
      try {
        const parsed = JSON.parse(await fsp.readFile(hiddenCacheFile, 'utf8'));
        return parsed && Array.isArray(parsed.entries) ? parsed : null;
      } catch {
        return null;
      }
    },

    async writeHiddenCache(data) {
      try {
        await fsp.mkdir(path.dirname(hiddenCacheFile), { recursive: true });
        await fsp.writeFile(hiddenCacheFile, JSON.stringify(data), 'utf8');
      } catch {
        // Cache is an optimisation; never break the scan for it.
      }
    },

    async removeTrashRecord(id) {
      const records = await readJsonArray(trashRecordsFile);
      await writeJsonArray(trashRecordsFile, records.filter((r) => r.id !== id));
    },
  };
}

module.exports = { createStore, MAX_LOG_ENTRIES, MAX_TRASH_RECORDS };
