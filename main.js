const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const defaultDir = () => (process.env.PORTABLE_EXECUTABLE_DIR ? path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'MBG-Data') : path.join(app.getPath('userData'), 'MBG-Data'));
const locFile = () => path.join(app.getPath('userData'), 'data-location.json');
const dataDir = () => { try { const c = JSON.parse(fs.readFileSync(locFile(), 'utf8')); if (c && c.dir && fs.existsSync(c.dir)) return c.dir; } catch (e) {} return defaultDir(); };
const dataFile = () => path.join(dataDir(), 'mbg-data.json');

ipcMain.handle('app:quit', () => { app.quit(); });
ipcMain.handle('app:ver', () => fmtVer(app.getVersion()));
/* مكان حفظ البيانات (حسابات، مواد، فواتير، صور… كلها في ملف واحد) */
ipcMain.handle('data:info', () => { const d = dataDir(); let size = 0; try { size = fs.statSync(path.join(d, 'mbg-data.json')).size; } catch (e) {} return { dir: d, def: defaultDir(), custom: d !== defaultDir(), size }; });
ipcMain.handle('data:choose', async () => {
  const { dialog } = require('electron'); const w = BrowserWindow.getAllWindows()[0];
  const r = await dialog.showOpenDialog(w, { title: 'اختر مجلد حفظ البيانات', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  const dir = r.filePaths[0]; let has = false; try { has = fs.existsSync(path.join(dir, 'mbg-data.json')); } catch (e) {}
  try { fs.mkdirSync(dir, { recursive: true }); const t = path.join(dir, '.mbg-test'); fs.writeFileSync(t, '1'); fs.unlinkSync(t); } catch (e) { return { ok: false, err: 'المجلد غير قابل للكتابة' }; }
  return { ok: true, dir, has };
});
ipcMain.handle('data:apply', (_e, o) => { try { if (o && o.reset) { try { fs.unlinkSync(locFile()); } catch (e) {} return true; } if (!o || !o.dir) return false; fs.writeFileSync(locFile(), JSON.stringify({ dir: o.dir }), 'utf8'); return true; } catch (e) { return false; } });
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


/* ===== مزامنة الأجهزة (رئيسي / فرعي) ===== */
const syncSrv = require('./sync-server');
let syncServer = null;
ipcMain.handle('sync:start', (_e, o) => {
  try { if (syncServer) { try { syncServer.close(); } catch (e) {} syncServer = null; }
    if (!o || !o.port) return false;
    syncServer = syncSrv.start({ port: o.port, token: o.token, run: (js) => { const w = BrowserWindow.getAllWindows()[0]; return w.webContents.executeJavaScript(js); } });
    return true; } catch (e) { return false; }
});
ipcMain.handle('sync:stop', () => { try { if (syncServer) syncServer.close(); } catch (e) {} syncServer = null; return true; });
ipcMain.handle('sync:fetch', (_e, o) => syncSrv.request(o));
ipcMain.handle('sync:ips', () => { const r = []; const n = require('os').networkInterfaces(); Object.keys(n).forEach(k => n[k].forEach(a => { if (a.family === 'IPv4' && !a.internal) r.push(a.address); })); return r; });

/* ===== فتح درج النقود (ESC/POS) ===== */
const PS_RAW = `param([string]$Printer,[string]$B64)
$src=@"
using System; using System.Runtime.InteropServices;
public class RawP {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Ansi)] public class DOCINFOA { [MarshalAs(UnmanagedType.LPStr)] public string pDocName; [MarshalAs(UnmanagedType.LPStr)] public string pOutputFile; [MarshalAs(UnmanagedType.LPStr)] public string pDataType; }
 [DllImport("winspool.Drv", EntryPoint="OpenPrinterA", SetLastError=true, CharSet=CharSet.Ansi, ExactSpelling=true)] public static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
 [DllImport("winspool.Drv", EntryPoint="ClosePrinter", SetLastError=true, ExactSpelling=true)] public static extern bool ClosePrinter(IntPtr h);
 [DllImport("winspool.Drv", EntryPoint="StartDocPrinterA", SetLastError=true, CharSet=CharSet.Ansi, ExactSpelling=true)] public static extern bool StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);
 [DllImport("winspool.Drv", EntryPoint="EndDocPrinter", SetLastError=true, ExactSpelling=true)] public static extern bool EndDocPrinter(IntPtr h);
 [DllImport("winspool.Drv", EntryPoint="StartPagePrinter", SetLastError=true, ExactSpelling=true)] public static extern bool StartPagePrinter(IntPtr h);
 [DllImport("winspool.Drv", EntryPoint="EndPagePrinter", SetLastError=true, ExactSpelling=true)] public static extern bool EndPagePrinter(IntPtr h);
 [DllImport("winspool.Drv", EntryPoint="WritePrinter", SetLastError=true, ExactSpelling=true)] public static extern bool WritePrinter(IntPtr h, IntPtr b, int c, out int w);
 public static bool Send(string printer, byte[] data){ IntPtr h; if(!OpenPrinter(printer, out h, IntPtr.Zero)) return false; DOCINFOA di=new DOCINFOA(); di.pDocName="Drawer"; di.pDataType="RAW"; bool ok=false;
  if(StartDocPrinter(h,1,di)){ if(StartPagePrinter(h)){ IntPtr p=Marshal.AllocCoTaskMem(data.Length); Marshal.Copy(data,0,p,data.Length); int w; ok=WritePrinter(h,p,data.Length,out w); Marshal.FreeCoTaskMem(p); EndPagePrinter(h);} EndDocPrinter(h);} ClosePrinter(h); return ok; }
}
"@
Add-Type -TypeDefinition $src
if([RawP]::Send($Printer,[Convert]::FromBase64String($B64))){exit 0}else{exit 1}`;
ipcMain.handle('print:silent', (_e, o) => new Promise((resolve) => { try { const w = BrowserWindow.getAllWindows()[0]; const opt = { silent: true, printBackground: true, deviceName: o.printer, margins: { marginType: 'none' } }; if (o.w && o.h) opt.pageSize = { width: Math.round(o.w * 1000), height: Math.round(o.h * 1000) }; else opt.pageSize = 'A4'; w.webContents.print(opt, (ok, err) => resolve({ ok, err })); } catch (e) { resolve({ ok: false, err: e.message }); } }));
ipcMain.handle('serial:last', () => global.lastPorts || []);
ipcMain.handle('serial:pick', (_e, n) => { global.pickPortName = n || ''; return true; });
ipcMain.handle('printers:list', async () => { try { const w = BrowserWindow.getAllWindows()[0]; const a = await w.webContents.getPrintersAsync(); return a.map(p => p.name); } catch (e) { return []; } });
ipcMain.handle('drawer:open', (_e, cfg) => new Promise((resolve) => {
  cfg = cfg || {};
  const pin = String(cfg.pin) === '1' ? 1 : 0;
  const buf = Buffer.from([0x1B, 0x70, pin, 0x32, 0xFA]);
  if (cfg.m === 'net') {
    const net = require('net'); let done = false; const fin = (r) => { if (!done) { done = true; resolve(r); } };
    const s = net.connect({ host: cfg.ip, port: parseInt(cfg.port) || 9100 }, () => { s.write(buf, () => { s.end(); fin({ ok: true }); }); });
    s.setTimeout(3000, () => { s.destroy(); fin({ ok: false, err: 'timeout' }); }); s.on('error', (er) => fin({ ok: false, err: er.message })); return;
  }
  if (cfg.m === 'win') {
    if (process.platform !== 'win32') return resolve({ ok: false, err: 'Windows only' });
    if (!cfg.printer) return resolve({ ok: false, err: 'no printer' });
    try {
      const f = path.join(require('os').tmpdir(), 'mbg-rawprint.ps1'); fs.writeFileSync(f, PS_RAW, 'utf8');
      require('child_process').execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', f, '-Printer', cfg.printer, '-B64', buf.toString('base64')], { windowsHide: true, timeout: 15000 }, (err) => resolve(err ? { ok: false, err: String(err.message || err).slice(0, 200) } : { ok: true }));
    } catch (e) { resolve({ ok: false, err: e.message }); }
    return;
  }
  resolve({ ok: false, err: 'off' });
}));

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
  ipcMain.removeHandler('win:min'); ipcMain.handle('win:min',()=>{ if(win.isFullScreen()) win.setFullScreen(false); win.minimize(); });
  win.loadFile('index.html');
  const ses = win.webContents.session;
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' || perm === 'serial'));
  ses.setPermissionCheckHandler(() => true);
  ses.setDevicePermissionHandler(() => true);
  ses.on('select-serial-port', (e, ports, wc, cb) => { e.preventDefault();
    global.lastPorts = ports.map(p => ({ name: p.displayName || p.portName || '', port: p.portName || '', vid: p.vendorId || '', pid: p.productId || '' }));
    const want = global.pickPortName; let p = want ? ports.find(x => (x.displayName || x.portName) === want || x.portName === want) : null; if (!p) p = ports[0];
    cb(p ? p.portId : ''); });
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
const _gotLock = app.requestSingleInstanceLock();
if (!_gotLock) { app.quit(); }
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } });
  app.whenReady().then(() => { createWindow(); setupUpdater(BrowserWindow.getAllWindows()[0]); });
}
app.on('window-all-closed', () => app.quit());
