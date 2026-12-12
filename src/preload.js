'use strict';
/**
 * Preload bridge: the only API the sandboxed renderer can call.
 * No filesystem access, no Node, no arbitrary IPC channels.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sohaj', {
  info: () => ipcRenderer.invoke('app:info'),
  getStorage: () => ipcRenderer.invoke('storage:get'),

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

  checkUpdates: (payload) => ipcRenderer.invoke('updates:check', payload),
  installUpdates: () => ipcRenderer.invoke('updates:install'),
  restartLaptop: () => ipcRenderer.invoke('updates:restart'),
  onUpdateLog: (callback) => {
    const listener = (_event, line) => callback(line);
    ipcRenderer.on('updates:log', listener);
    return () => ipcRenderer.removeListener('updates:log', listener);
  },

  listLog: () => ipcRenderer.invoke('log:list'),
  clearLog: () => ipcRenderer.invoke('log:clear'),
});
