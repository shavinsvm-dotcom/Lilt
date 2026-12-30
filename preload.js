const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.send('window:minimize'),
  toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
  close: () => ipcRenderer.send('window:close'),
  getState: () => ipcRenderer.invoke('window:get-state'),
  onStateChange: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('window:state', listener);
    return () => ipcRenderer.removeListener('window:state', listener);
  },
});

contextBridge.exposeInMainWorld('lilt', {
  catalog: {
    request: (request) => ipcRenderer.invoke('lilt:catalog-request', request),
  },
  net: {
    request: (request) => ipcRenderer.invoke('lilt:net-request', request),
  },
  info: () => ipcRenderer.invoke('lilt:info'),
  openExternal: (url) => ipcRenderer.invoke('lilt:open-external', url),
  onCacheChange: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('lilt:cache-changed', listener);
    return () => ipcRenderer.removeListener('lilt:cache-changed', listener);
  },
});
