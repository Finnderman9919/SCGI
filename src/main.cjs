const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { createServer, addresses } = require('./server.cjs');
const { connect } = require('./telemetry.cjs');

const defaults = { maxSpeed: 200, unit: 'km/h', rawUnit: 'm/s', warningSpeed: 0, mode: 'demo', showFuel: true };
let settings = { ...defaults }, server, win, stop, timer, port, status = 'Demo mode', frame = null;
let settingsFile, gamePassphrase = '';
function clean(input) {
  const n = Number(input.maxSpeed);
  const w = Number(input.warningSpeed);
  return {
    maxSpeed: Number.isFinite(n) ? Math.min(3000, Math.max(10, Math.round(n))) : 200,
    warningSpeed: Number.isFinite(w) ? Math.min(3000, Math.max(0, Math.round(w))) : 0,
    unit: ['km/h','mph','m/s'].includes(input.unit) ? input.unit : 'km/h',
    rawUnit: ['m/s','km/h','mph'].includes(input.rawUnit) ? input.rawUnit : 'm/s',
    mode: input.mode === 'live' ? 'live' : 'demo',
    showFuel: input.showFuel !== false
  };
}
function save() { fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); }
function info() { return { settings, status, addresses: addresses(port), port }; }
function publish() {
  server?.publish({ settings, status, frame, timestamp: Date.now() });
  if (win && !win.isDestroyed()) win.webContents.send('info', info());
}
function stopSource() { if (stop) stop(); stop = null; clearInterval(timer); timer = null; frame = null; }
function startSource() {
  stopSource();
  if (settings.mode === 'demo') {
    status = 'Demo mode';
    const start = Date.now();
    const tick = () => {
      const t = (Date.now() - start) / 1000;
      frame = { name: 'RSI URSA', type: 'VEHICLE_TYPE_GROUND',
        speed: Math.max(0, 15 + 11 * Math.sin(t / 4)), hull: 0.96, hydrogen: 0.72,
        quantum: null, heading: (42 + t * 2) % 360, mode: 'SCM', lights: true,
        power: true, engine: true, boost: null, temperature: -24,
        warnings: { power: 'off', cooling: Math.sin(t / 9) > 0.85 ? 'warning' : 'off', proximity: 'off', sensors: 'off', thrusters: 'off' } };
      publish();
    };
    tick(); timer = setInterval(tick, 100);
  } else {
    status = 'Connecting to Star Citizen';
    try { stop = connect(f => { frame = f; publish(); }, s => { status = s; if (!s.startsWith('Live')) frame = null; publish(); }, gamePassphrase); }
    catch (e) { status = 'Telemetry setup failed: ' + e.message; }
    publish();
  }
}
app.whenReady().then(async () => {
  settingsFile = path.join(app.getPath('userData'), 'settings.json');
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
  try { settings = clean({ ...defaults, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }); } catch {}
  server = createServer({ settings, status, frame });
  try { port = await server.listen(); }
  catch { port = await server.listen(0); }
  ipcMain.handle('get-info', () => info());
  ipcMain.handle('settings', (_, next) => {
    const previous = settings.mode;
    settings = clean({ ...settings, ...next }); save();
    if (previous !== settings.mode) startSource(); else publish();
    return info();
  });
  ipcMain.handle('open-display', () => shell.openExternal('http://127.0.0.1:' + port + '/'));
  ipcMain.handle('game-passphrase', (_, value) => {
    gamePassphrase = typeof value === 'string' ? value.trim().slice(0, 256) : '';
    if (settings.mode === 'live') startSource();
    return true;
  });
  win = new BrowserWindow({ width: 1400, height: 900, minWidth: 850, minHeight: 620, show: !process.env.SC_CAPTURE,
    backgroundColor: '#0b1119', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false } });
  win.loadURL('http://127.0.0.1:' + port + '/desktop');
  startSource();
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { stopSource(); server?.close(); });
