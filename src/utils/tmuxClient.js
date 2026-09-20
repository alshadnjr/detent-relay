// Client-side IPC wrapper for Electron with fallback mock for web preview
export const isElectron = typeof window !== 'undefined' && Boolean(window.electronAPI);

export const tmuxClient = {
  async shiftGear(gearKey) {
    if (isElectron) {
      return await window.electronAPI.shiftGear(gearKey);
    }
    console.log(`[Mock Tmux] shift-gear: ${gearKey}`);
    return { success: true, gearKey, mock: true };
  },

  async getAppState() {
    if (isElectron) {
      return await window.electronAPI.getAppState();
    }
    const params = new URLSearchParams(window.location.search);
    return {
      isDemoMode: params.get('demo') === '1',
      targetSession: 'gemshift0',
    };
  },

  async sendCustomCommand(command) {
    if (isElectron) {
      return await window.electronAPI.sendCustomCommand(command);
    }
    console.log(`[Mock Tmux] send-command: ${command}`);
    return { success: true, command, mock: true };
  },

  async getStatus() {
    if (isElectron) {
      return await window.electronAPI.getTmuxStatus();
    }
    return {
      isAlive: true,
      session: 'gemshift0 (demo)',
      pane: 'gemshift0:0.0',
      activeModel: 'gemini-2.5-flash',
      lastCommand: { command: '/model set gemini-2.5-flash', success: true, timestamp: Date.now() },
    };
  },

  async getModelsConfig() {
    if (isElectron) {
      return await window.electronAPI.getModelsConfig();
    }
    return {
      defaultSession: 'gemshift0',
      targetPane: 'gemshift0:0.0',
      soundEnabled: true,
      gears: {
        "1": { key: "1", name: "Flash-Lite", modelId: "gemini-3.1-flash-lite", command: "/model set gemini-3.1-flash-lite", description: "Ultra-fast low latency", color: "#38bdf8", tag: "SPEED" },
        "2": { key: "2", name: "Flash", modelId: "gemini-2.5-flash", command: "/model set gemini-2.5-flash", description: "Balanced speed & smarts", color: "#fbbf24", tag: "BALANCED" },
        "3": { key: "3", name: "Pro", modelId: "gemini-2.5-pro", command: "/model set gemini-2.5-pro", description: "Maximum reasoning & depth", color: "#a855f7", tag: "COMPLEX" },
        "4": { key: "4", name: "Auto", modelId: "auto", command: "/model set auto", description: "Adaptive model routing", color: "#34d399", tag: "DEFAULT" },
        "R": { key: "R", name: "Reset", modelId: "auto", command: "/model set auto", description: "Reset to default model", color: "#f43f5e", tag: "RESET" }
      }
    };
  },

  async saveModelsConfig(config) {
    if (isElectron) {
      return await window.electronAPI.saveModelsConfig(config);
    }
    return { success: true };
  },

  async setAlwaysOnTop(flag) {
    if (isElectron) {
      return await window.electronAPI.setAlwaysOnTop(flag);
    }
    return flag;
  },

  minimize() {
    if (isElectron) window.electronAPI.minimizeWindow();
  },

  close() {
    if (isElectron) window.electronAPI.closeWindow();
  },

  subscribe(callback) {
    if (isElectron) {
      return window.electronAPI.onTmuxUpdate(callback);
    }
    const interval = setInterval(() => {
      callback({
        isAlive: true,
        session: 'gemshift0 (demo)',
        pane: 'gemshift0:0.0',
        activeModel: 'Auto',
        lastCommand: { command: 'Ready', success: true, timestamp: Date.now() },
      });
    }, 2000);
    return () => clearInterval(interval);
  }
};
