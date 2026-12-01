const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const dataDir = () => (process.env.PORTABLE_EXECUTABLE_DIR ? path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'MBG-Data') : path.join(app.getPath('userData'), 'MBG-Data'));
const dataFile = () => path.join(dataDir(), 'mbg-data.json');

ipcMain.handle('app:quit', () => { app.quit(); });
ipcMain.handle('db:load', () => {
  try { return JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch (e) { return null; }
});
ipcMain.handle('db:save', (_e, json) => {
  fs.mkdirSync(dataDir(), { recursive: true });
  const f = dataFile(), tmp = f + '.tmp';
  fs.writeFileSync(tmp, json, 'utf8');
  if (fs.existsSync(f)) { try { fs.copyFileSync(f, f + '.bak'); } catch (e) {} }
  fs.renameSync(tmp, f);
  return true;
});

const fmtVer = (v) => { const p = String(v || '1.0.0').split('.'); return p[0] + '.' + String(parseInt(p[2] || 0) + 1000 * parseInt(p[1] || 0)).padStart(3, '0'); };
function createWindow() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1280, height: 800, title: 'MBG Accounting and Cashier Program  v' + fmtVer(app.getVersion()),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.webContents.setWindowOpenHandler(({ url, frameName }) => { if (frameName === 'mbgcust') return { action: 'allow', overrideBrowserWindowOptions: { width: 1000, height: 640, autoHideMenuBar: true, title: 'Klantscherm' } }; if (/^(https:\/\/|mailto:)/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.maximize(); win.setFullScreen(true);
  win.webContents.on('before-input-event',(e,i)=>{ if(i.type==='keyDown'&&i.key==='F11'){ e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
  ipcMain.removeHandler('win:fs'); ipcMain.handle('win:fs',()=>{ win.setFullScreen(!win.isFullScreen()); return win.isFullScreen(); });
  win.loadFile('index.html');
  const ses = win.webContents.session;
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' || perm === 'serial'));
  ses.setPermissionCheckHandler(() => true);
  ses.setDevicePermissionHandler(() => true);
  ses.on('select-serial-port', (e, ports, wc, cb) => { e.preventDefault(); cb(ports[0] ? ports[0].portId : ''); });
}
function setupUpdater(win) {
  if (!app.isPackaged) return;
  let au; try { au = require('electron-updater').autoUpdater; } catch (e) { return; }
  const send = (o) => { try { win.webContents.send('upd:state', o); } catch (e) {} };
  au.autoDownload = true; au.autoInstallOnAppQuit = true;
  au.on('update-available', (i) => send({ state: 'available', version: i && i.version }));
  au.on('download-progress', (p) => send({ state: 'downloading', percent: Math.round(p.percent || 0) }));
  au.on('update-downloaded', (i) => send({ state: 'ready', version: i && i.version }));
  au.on('update-not-available', () => send({ state: 'none' }));
  au.on('error', () => send({ state: 'error' }));
  const check = () => { try { au.checkForUpdates().catch(() => {}); } catch (e) {} };
  setTimeout(check, 4000); setInterval(check, 60 * 1000);
  ipcMain.handle('upd:check', () => { check(); return true; });
  ipcMain.handle('upd:install', () => { au.quitAndInstall(false, true); });
}
app.whenReady().then(() => { createWindow(); setupUpdater(BrowserWindow.getAllWindows()[0]); });
app.on('window-all-closed', () => app.quit());
