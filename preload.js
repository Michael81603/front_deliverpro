const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  request: (payload) => ipcRenderer.invoke('backend:request', payload),
});
