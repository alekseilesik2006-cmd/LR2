const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getVideoSources: () => ipcRenderer.invoke('get-video-sources'),
  showSourceMenu: sources => ipcRenderer.invoke('show-source-menu', sources),
  saveVideo: bytes => ipcRenderer.invoke('save-video', bytes),
  openVideo: () => ipcRenderer.invoke('open-video')
});
