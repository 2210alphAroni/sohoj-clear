'use strict';
/**
 * Preload bridge: the only API the sandboxed renderer can call.
 * No filesystem access, no Node, no arbitrary IPC channels. Every
 * argument is validated again in the main process.
 */
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('sohaj', {
  info: () => ipcRenderer.invoke('app:info'),
  getStorage: () => ipcRenderer.invoke('storage:get'),
  copyText: (text) => ipcRenderer.invoke('clipboard:copy', { text }),

  scanJunk: () => ipcRenderer.invoke('junk:scan'),
  cleanJunk: (ids) => ipcRenderer.invoke('junk:clean', ids),

  pickItems: (kind) => ipcRenderer.invoke('pick:items', kind),
  deletePicked: (payload) => ipcRenderer.invoke('pick:delete', payload),

  scanPersonal: () => ipcRenderer.invoke('personal:scan'),
  deletePersonal: (payload) => ipcRenderer.invoke('personal:delete', payload),

  listRestore: () => ipcRenderer.invoke('restore:list'),
  restoreItem: (id) => ipcRenderer.invoke('restore:item', id),
  restoreAll: () => ipcRenderer.invoke('restore:all'),
  permanentDeleteTrashed: (id) => ipcRenderer.invoke('restore:permanent', id),
  permanentDeleteAllTrashed: (payload) => ipcRenderer.invoke('restore:permanentAll', payload),
  forgetTrashed: (id) => ipcRenderer.invoke('restore:forget', id),
  clearUnavailableTrashed: () => ipcRenderer.invoke('restore:clearUnavailable'),

  listApps: () => ipcRenderer.invoke('apps:list'),
  listCatalog: (lang) => ipcRenderer.invoke('catalog:list', { lang: String(lang || 'bn') }),
  simulateUninstall: (key) => ipcRenderer.invoke('apps:simulateUninstall', { key }),
  simulateInstall: (id) => ipcRenderer.invoke('catalog:simulateInstall', { id }),
  installCatalogApp: (id) => ipcRenderer.invoke('catalog:install', { id }),
  uninstallApp: (key) => ipcRenderer.invoke('apps:uninstall', { key }),
  onAppsLog: (callback) => subscribe('apps:log', callback),

  listCommands: (lang) => ipcRenderer.invoke('commands:list', { lang: String(lang || 'bn') }),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  setTheme: (theme) => ipcRenderer.invoke('settings:setTheme', { theme }),
  setLang: (lang) => ipcRenderer.invoke('settings:setLang', { lang }),

  scanHidden: (force) => ipcRenderer.invoke('hidden:scan', { force: Boolean(force) }),
  deleteHidden: (payload) => ipcRenderer.invoke('hidden:delete', payload),

  checkUpdates: (payload) => ipcRenderer.invoke('updates:check', payload),
  installUpdates: () => ipcRenderer.invoke('updates:install'),
  restartLaptop: () => ipcRenderer.invoke('updates:restart'),
  onUpdateLog: (callback) => subscribe('updates:log', callback),
  onUpdateProgress: (callback) => subscribe('updates:progress', callback),

  // Real-time: main process reports which areas changed on disk.
  onLiveChanged: (callback) => subscribe('live:changed', callback),

  listLog: () => ipcRenderer.invoke('log:list'),
  clearLog: () => ipcRenderer.invoke('log:clear'),
});
