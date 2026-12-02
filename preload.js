const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('db:load'),
  save: (json) => ipcRenderer.invoke('db:save', json),
  onUpdate: (cb) => ipcRenderer.on('upd:state', (_e, o) => cb(o)),
  checkUpdate: () => ipcRenderer.invoke('upd:check'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  listPrinters: () => ipcRenderer.invoke('printers:list'),
  openDrawer: (cfg) => ipcRenderer.invoke('drawer:open', cfg),
  printSilent: (o) => ipcRenderer.invoke('print:silent', o),
  toggleFull: () => ipcRenderer.invoke('win:fs'),
  minimizeApp: () => ipcRenderer.invoke('win:min'),
  installUpdate: () => ipcRenderer.invoke('upd:install')
});
