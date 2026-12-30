// Pont sécurisé vers le processus principal : bibliothèque, stockage local, mises à jour, réseau, zoom
const { contextBridge, ipcRenderer, webFrame } = require('electron');
contextBridge.exposeInMainWorld('lib', { call: (op, args) => ipcRenderer.invoke('lib', op, args || {}) });
contextBridge.exposeInMainWorld('appHost', {
  onNav: cb => ipcRenderer.on('nav', (e, d) => cb(d)),
  store: (op, args) => ipcRenderer.invoke('store', op, args || {}),
  viewer: (op, args) => ipcRenderer.invoke('viewer', op, args || {}),
  langue: l => ipcRenderer.invoke('langue', String(l)),
  about: () => ipcRenderer.invoke('about'),
  update: (op, args) => ipcRenderer.invoke('update', op, args || {}),
  onUpdate: cb => ipcRenderer.on('update-status', (e, s) => cb(s)),
  net: (url, opts) => ipcRenderer.invoke('net', url, opts || {}),
  zoom: f => { try { webFrame.setZoomFactor(f); } catch (e) { /* rien */ } },
});
