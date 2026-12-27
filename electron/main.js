import { app, BrowserWindow, ipcMain, screen, session } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createConfigStore, launchSessionFrom, resolveTarget } from './configStore.js';
import { createTmuxBridge, parseActiveModel } from './tmuxBridge.js';
import { validateCommand, validateGearKey } from './tmuxSecurity.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexFile = path.join(rootDir, 'dist', 'index.html');

// Only `npm run dev` may load the page from the Vite server. The page can type into your
// terminal, so nothing else that happens to use that port must ever be opened here.
const isDev = !app.isPackaged && process.env.NODE_ENV === 'development';
const DEV_URL = 'http://localhost:5173';

const isDemoMode = process.argv.includes('--demo');
const isSimulated = isDemoMode && !process.argv.includes('--live');
const launchSession = launchSessionFrom(process.argv, process.env);

const tmux = createTmuxBridge();
let store = null;
let mainWindow = null;
let pollTimer = null;
let lastCommand = {
  command: isDemoMode ? `Demo Mode (${isSimulated ? 'Simulation' : 'Live'})` : 'Ready',
  success: true,
  timestamp: Date.now(),
};

const currentTarget = () => resolveTarget(store.load(), launchSession);

async function getStatus() {
  const { session: name, pane } = currentTarget();
  const status = { isAlive: false, session: name, pane, activeModel: 'No Session', lastCommand };
  if (isDemoMode) return { ...status, isAlive: true, session: `${name} (demo)`, activeModel: 'Demo Showcase' };
  if (!tmux.isInstalled()) return { ...status, error: 'tmux is not installed' };
  if (!(await tmux.hasSession(name))) return status;
  try {
    return { ...status, isAlive: true, activeModel: parseActiveModel(await tmux.readScreen(pane)) || 'Auto' };
  } catch (err) {
    return { ...status, activeModel: 'Error', error: err.message };
  }
}

async function typeCommand(command) {
  if (isSimulated) return { success: true, demo: true };
  const { session: name, pane } = currentTarget();
  if (!tmux.isInstalled()) return { success: false, error: 'tmux is not installed' };
  if (!(await tmux.hasSession(name))) {
    return { success: false, error: `No tmux session '${name}'. Start one: tmux new -s ${name} gemini` };
  }
  try {
    await tmux.sendLine(pane, command);
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err.stderr || err.message).trim() };
  }
}

async function shiftGear(gearKey) {
  const { gears } = store.load();
  if (!validateGearKey(gearKey, gears)) {
    lastCommand = { command: 'Unknown gear', success: false, timestamp: Date.now(), error: 'Gear not mapped' };
    return { success: false, error: 'Unknown gear key' };
  }

  const gear = gears[gearKey];
  const check = validateCommand(gear.command);
  const result = check.ok ? await typeCommand(check.value) : { success: false, error: check.error };
  lastCommand = {
    command: result.demo ? `${gear.command} (simulated)` : gear.command,
    gear: gearKey,
    modelId: gear.modelId,
    name: gear.name,
    success: result.success,
    timestamp: Date.now(),
    ...(result.error && { error: result.error }),
  };
  setTimeout(pushStatus, 350);
  return { ...result, gear, command: gear.command };
}

async function pushStatus() {
  const status = await getStatus();
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('tmux-update', status);
}

function schedulePoll() {
  clearTimeout(pollTimer);
  const requested = Number(store.load().syncIntervalMs) || 1500;
  pollTimer = setTimeout(async () => {
    await pushStatus();
    if (mainWindow) schedulePoll();
  }, Math.min(60_000, Math.max(500, requested)));
}

function savedBounds() {
  const saved = store.loadWindow();
  if (!saved || ![saved.x, saved.y, saved.width, saved.height].every(Number.isFinite)) return {};
  const visible = screen.getAllDisplays().some(({ bounds: b }) =>
    saved.x >= b.x - 50 && saved.x <= b.x + b.width - 50 && saved.y >= b.y - 50 && saved.y <= b.y + b.height - 50);
  return visible ? saved : { width: saved.width, height: saved.height };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 380,
    height: 730,
    ...savedBounds(),
    minWidth: 360,
    minHeight: 730,
    maxWidth: 440,
    maxHeight: 790,
    resizable: true,
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(rootDir, 'electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
    },
  });

  let saveTimer = null;
  const saveSoon = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) store.saveWindow(mainWindow.getBounds());
    }, 300);
  };
  mainWindow.on('resize', saveSoon);
  mainWindow.on('move', saveSoon);
  mainWindow.on('close', () => store.saveWindow(mainWindow.getBounds()));
  mainWindow.on('closed', () => {
    clearTimeout(saveTimer);
    clearTimeout(pollTimer);
    mainWindow = null;
  });

  const query = isDemoMode ? { demo: '1' } : {};
  if (isDev) mainWindow.loadURL(`${DEV_URL}/?${new URLSearchParams(query)}`);
  else mainWindow.loadFile(indexFile, { query });
  schedulePoll();
}

function isOwnPage(url) {
  if (!url) return false;
  if (isDev) return new URL(url).origin === DEV_URL;
  return url.split(/[?#]/)[0] === pathToFileURL(indexFile).href;
}

// Every request that reaches tmux or the settings file must come from this app's own page
function handle(channel, listener) {
  ipcMain.handle(channel, (event, ...args) => {
    const frame = event.senderFrame;
    if (!frame || frame.parent || !isOwnPage(frame.url)) throw new Error('Request refused');
    return listener(...args);
  });
}

handle('shift-gear', shiftGear);
handle('send-command', (command) => {
  const check = validateCommand(command);
  return check.ok ? typeCommand(check.value) : { success: false, error: check.error };
});
handle('get-app-state', () => ({ isDemoMode, targetSession: currentTarget().session, targetPane: currentTarget().pane }));
handle('get-tmux-status', getStatus);
handle('get-models-config', () => store.load());
handle('save-models-config', (config) => {
  const result = store.save(config);
  if (result.success) pushStatus();
  return result;
});
handle('set-always-on-top', (flag) => {
  mainWindow?.setAlwaysOnTop(Boolean(flag), 'screen-saver');
  return mainWindow?.isAlwaysOnTop() ?? false;
});
handle('minimize-window', () => mainWindow?.minimize());
handle('close-window', () => mainWindow?.close());

app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event) => {
    if (!isOwnPage(event.url)) event.preventDefault();
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
});

app.whenReady().then(() => {
  store = createConfigStore({
    defaultsFile: path.join(rootDir, 'models.json'),
    userDir: app.getPath('userData'),
  });
  // Electron would otherwise download a spelling dictionary on Linux at every start
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setSpellCheckerLanguages([]);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => app.quit());
