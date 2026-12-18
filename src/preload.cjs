const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('companion', {
  info: () => ipcRenderer.invoke('get-info'),
  settings: value => ipcRenderer.invoke('settings', value),
  openDisplay: () => ipcRenderer.invoke('open-display'),
  gamePassphrase: value => ipcRenderer.invoke('game-passphrase', value),
  onInfo: callback => ipcRenderer.on('info', (_, value) => callback(value))
});
