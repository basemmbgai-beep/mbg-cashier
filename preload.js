const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('db:load'),
  save: (json) => ipcRenderer.invoke('db:save', json),
  onUpdate: (cb) => ipcRenderer.on('upd:state', (_e, o) => cb(o)),
  checkUpdate: () => ipcRenderer.invoke('upd:check'),
  dataInfo: () => ipcRenderer.invoke('data:info'),
  dataChoose: () => ipcRenderer.invoke('data:choose'),
  dataApply: (o) => ipcRenderer.invoke('data:apply', o),
  appVersion: () => ipcRenderer.invoke('app:ver'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  serialLast: () => ipcRenderer.invoke('serial:last'),
  serialPick: (n) => ipcRenderer.invoke('serial:pick', n),
  listPrinters: () => ipcRenderer.invoke('printers:list'),
  openDrawer: (cfg) => ipcRenderer.invoke('drawer:open', cfg),
  printSilent: (o) => ipcRenderer.invoke('print:silent', o),
  toggleFull: () => ipcRenderer.invoke('win:fs'),
  minimizeApp: () => ipcRenderer.invoke('win:min'),
  syncStart: (o) => ipcRenderer.invoke('sync:start', o),
  syncStop: () => ipcRenderer.invoke('sync:stop'),
  syncFetch: (o) => ipcRenderer.invoke('sync:fetch', o),
  syncIps: () => ipcRenderer.invoke('sync:ips'),
  installUpdate: () => ipcRenderer.invoke('upd:install')
});
