import { app, BrowserWindow, ipcMain, screen } from 'electron';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const execPromise = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

let mainWindow = null;
const modelsConfigPath = path.join(rootDir, 'models.json');
const windowStatePath = path.join(rootDir, 'window-state.json');

let modelsConfig = {};
let targetSession = 'gemshift0';
let targetPane = 'gemshift0:0.0';
let statusPollInterval = null;
let isDemoMode = process.argv.includes('--demo');
let isLiveMode = process.argv.includes('--live');

let lastCommandStatus = {
  command: isDemoMode ? (isLiveMode ? 'Demo Mode (Live)' : 'Demo Mode (Simulation)') : 'Ready',
  success: true,
  timestamp: Date.now(),
};

// Parse CLI flags or env vars
const sessionArg = process.argv.find(arg => arg.startsWith('--session='));
if (sessionArg) {
  targetSession = sessionArg.split('=')[1];
  targetPane = `${targetSession}:0.0`;
} else if (process.env.GEMINI_SHIFT_SESSION) {
  targetSession = process.env.GEMINI_SHIFT_SESSION;
  targetPane = `${targetSession}:0.0`;
}

function loadWindowState() {
  try {
    if (fs.existsSync(windowStatePath)) {
      const data = JSON.parse(fs.readFileSync(windowStatePath, 'utf-8'));
      // Validate that coordinates are on an active display
      const displays = screen.getAllDisplays();
      const onScreen = displays.some(display => {
        const { x, y, width, height } = display.bounds;
        return (
          data.x >= x - 50 &&
          data.x <= x + width &&
          data.y >= y - 50 &&
          data.y <= y + height
        );
      });
      if (onScreen) return data;
    }
  } catch (err) {
    console.error('Failed to load window-state.json:', err);
  }
  return null;
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const bounds = mainWindow.getBounds();
    fs.writeFileSync(windowStatePath, JSON.stringify(bounds, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save window-state.json:', err);
  }
}

function loadConfig() {
  try {
    if (fs.existsSync(modelsConfigPath)) {
      const data = fs.readFileSync(modelsConfigPath, 'utf-8');
      modelsConfig = JSON.parse(data);
      if (!sessionArg && modelsConfig.defaultSession) {
        targetSession = modelsConfig.defaultSession;
        targetPane = modelsConfig.targetPane || `${targetSession}:0.0`;
      }
    }
  } catch (err) {
    console.error('Failed to load models.json:', err);
  }
}

function saveConfig(newConfig) {
  try {
    modelsConfig = newConfig;
    fs.writeFileSync(modelsConfigPath, JSON.stringify(newConfig, null, 2), 'utf-8');
    if (newConfig.defaultSession && !sessionArg) {
      targetSession = newConfig.defaultSession;
      targetPane = newConfig.targetPane || `${targetSession}:0.0`;
    }
    return { success: true };
  } catch (err) {
    console.error('Failed to save models.json:', err);
    return { success: false, error: err.message };
  }
}

async function checkTmuxSession() {
  try {
    await execPromise(`tmux has-session -t ${targetSession}`);
    return true;
  } catch {
    return false;
  }
}

async function captureTmuxPane() {
  if (isDemoMode) {
    return {
      isAlive: true,
      session: `${targetSession} (demo)`,
      pane: targetPane,
      activeModel: 'Demo Showcase',
      lastCommand: lastCommandStatus,
    };
  }

  try {
    const isAlive = await checkTmuxSession();
    if (!isAlive) {
      return {
        isAlive: false,
        session: targetSession,
        pane: targetPane,
        activeModel: 'No Session',
        lastCommand: lastCommandStatus,
      };
    }

    const { stdout } = await execPromise(`tmux capture-pane -t ${targetPane} -p`);
    const lines = stdout.split('\n');
    let detectedModel = null;

    // 1. Search for confirmation message "Model set to <model>"
    for (let i = lines.length - 1; i >= 0; i--) {
      const match = lines[i].match(/Model set to ([\w.-]+)/);
      if (match) {
        detectedModel = match[1];
        break;
      }
    }

    // 2. If not found in messages, check footer status bar
    if (!detectedModel) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('/model')) {
          const valLine = lines[i + 1] || '';
          const parts = valLine.trim().split(/\s{2,}/);
          if (parts.length > 0) {
            const candidate = parts[parts.length - 1].trim();
            if (candidate && candidate !== 'Auto') {
              detectedModel = candidate;
              break;
            }
          }
        }
      }
    }

    return {
      isAlive: true,
      session: targetSession,
      pane: targetPane,
      activeModel: detectedModel || 'Auto',
      lastCommand: lastCommandStatus,
    };
  } catch (err) {
    return {
      isAlive: false,
      session: targetSession,
      pane: targetPane,
      activeModel: 'Error',
      error: err.message,
      lastCommand: lastCommandStatus,
    };
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function executeShiftGear(gearKey) {
  loadConfig();
  const gear = modelsConfig.gears?.[gearKey];
  if (!gear) {
    lastCommandStatus = {
      command: `Unknown gear ${gearKey}`,
      success: false,
      timestamp: Date.now(),
      error: 'Gear not mapped',
    };
    return { success: false, error: 'Unknown gear key' };
  }

  if (isDemoMode && !isLiveMode) {
    lastCommandStatus = {
      command: `${gear.command} (simulated)`,
      gear: gearKey,
      modelId: gear.modelId,
      name: gear.name,
      success: true,
      timestamp: Date.now(),
    };
    return { success: true, gear, command: gear.command, demo: true };
  }

  const isAlive = await checkTmuxSession();
  if (!isAlive) {
    lastCommandStatus = {
      command: gear.command,
      gear: gearKey,
      success: false,
      timestamp: Date.now(),
      error: `Tmux session '${targetSession}' not found`,
    };
    return {
      success: false,
      error: `tmux session '${targetSession}' is not running. Start it with gemini-shift!`,
    };
  }

  try {
    // 1. Clear input line with C-u
    await execPromise(`tmux send-keys -t ${targetPane} C-u`);
    await sleep(80);

    // 2. Send command string with literal flag -l
    await execPromise(`tmux send-keys -t ${targetPane} -l ${JSON.stringify(gear.command)}`);
    await sleep(100);

    // 3. Send Enter
    await execPromise(`tmux send-keys -t ${targetPane} Enter`);

    lastCommandStatus = {
      command: gear.command,
      gear: gearKey,
      modelId: gear.modelId,
      name: gear.name,
      success: true,
      timestamp: Date.now(),
    };

    // Push immediate status capture to window
    setTimeout(async () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        const status = await captureTmuxPane();
        mainWindow.webContents.send('tmux-update', status);
      }
    }, 350);

    return { success: true, gear, command: gear.command };
  } catch (err) {
    lastCommandStatus = {
      command: gear.command,
      gear: gearKey,
      success: false,
      timestamp: Date.now(),
      error: err.message,
    };
    return { success: false, error: err.message };
  }
}

function createWindow() {
  loadConfig();
  const savedState = loadWindowState();

  mainWindow = new BrowserWindow({
    width: savedState?.width || 380,
    height: savedState?.height || 660,
    x: savedState?.x,
    y: savedState?.y,
    minWidth: 360,
    minHeight: 620,
    maxWidth: 440,
    maxHeight: 760,
    resizable: true,
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    titleBarStyle: 'customButtonsOnHover',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  // Track window movements and resizes
  let resizeTimeout = null;
  const debouncedSaveState = () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(saveWindowState, 300);
  };

  mainWindow.on('resize', debouncedSaveState);
  mainWindow.on('move', debouncedSaveState);

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const demoQuery = isDemoMode ? '?demo=1' : '';

  if (isDev && process.env.NODE_ENV !== 'production') {
    mainWindow.loadURL(`http://localhost:5173${demoQuery}`).catch(() => {
      mainWindow.loadFile(path.join(rootDir, 'dist/index.html'), { query: isDemoMode ? { demo: '1' } : {} });
    });
  } else {
    mainWindow.loadFile(path.join(rootDir, 'dist/index.html'), { query: isDemoMode ? { demo: '1' } : {} });
  }

  // Poll status periodically
  if (statusPollInterval) clearInterval(statusPollInterval);
  statusPollInterval = setInterval(async () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const status = await captureTmuxPane();
      mainWindow.webContents.send('tmux-update', status);
    }
  }, modelsConfig.syncIntervalMs || 1500);

  mainWindow.on('closed', () => {
    saveWindowState();
    mainWindow = null;
    if (statusPollInterval) clearInterval(statusPollInterval);
  });
}

// IPC Handlers
ipcMain.handle('shift-gear', async (_event, gearKey) => {
  return await executeShiftGear(gearKey);
});

ipcMain.handle('get-app-state', () => {
  return {
    isDemoMode,
    targetSession,
    targetPane,
  };
});

ipcMain.handle('send-command', async (_event, command) => {
  try {
    await execPromise(`tmux send-keys -t ${targetPane} C-u`);
    await sleep(60);
    await execPromise(`tmux send-keys -t ${targetPane} -l ${JSON.stringify(command)}`);
    await sleep(80);
    await execPromise(`tmux send-keys -t ${targetPane} Enter`);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('get-tmux-status', async () => {
  return await captureTmuxPane();
});

ipcMain.handle('get-models-config', async () => {
  loadConfig();
  return modelsConfig;
});

ipcMain.handle('save-models-config', async (_event, newConfig) => {
  return saveConfig(newConfig);
});

ipcMain.handle('set-always-on-top', (_event, flag) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag, 'screen-saver');
    return mainWindow.isAlwaysOnTop();
  }
  return false;
});

ipcMain.handle('minimize-window', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('close-window', () => {
  if (mainWindow) mainWindow.close();
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  saveWindowState();
  if (statusPollInterval) clearInterval(statusPollInterval);
  app.quit();
});
