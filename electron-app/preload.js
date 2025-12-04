const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectImage: () => ipcRenderer.invoke('select-image'),
  predictImage: (imagePath) => ipcRenderer.invoke('predict-image', imagePath),
  checkAPI: () => ipcRenderer.invoke('check-api'),
  onAPIStatus: (callback) => ipcRenderer.on('api-status', callback)
});