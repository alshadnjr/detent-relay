const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  shiftGear: (gearKey) => ipcRenderer.invoke('shift-gear', gearKey),
  getAppState: () => ipcRenderer.invoke('get-app-state'),
  sendCustomCommand: (command) => ipcRenderer.invoke('send-command', command),
  getTmuxStatus: () => ipcRenderer.invoke('get-tmux-status'),
  getModelsConfig: () => ipcRenderer.invoke('get-models-config'),
  saveModelsConfig: (config) => ipcRenderer.invoke('save-models-config', config),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('set-always-on-top', flag),
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  onTmuxUpdate: (callback) => {
    const subscription = (_event, data) => callback(data);
    ipcRenderer.on('tmux-update', subscription);
    return () => ipcRenderer.removeListener('tmux-update', subscription);
  }
});
