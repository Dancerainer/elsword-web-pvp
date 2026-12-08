const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', Object.freeze({
  action: command => ipcRenderer.invoke('launcher:action', command),
  setServer: value => ipcRenderer.invoke('launcher:server', value),
  ready: () => ipcRenderer.invoke('launcher:state'),
  onState: callback => ipcRenderer.on('launcher:state', (_event, value) => callback(value)),
}));
