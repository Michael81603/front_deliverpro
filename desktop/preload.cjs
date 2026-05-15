const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  getConfig: () => ipcRenderer.invoke('desktop:config'),
  request: (payload) => ipcRenderer.invoke('backend:request', payload),
});
