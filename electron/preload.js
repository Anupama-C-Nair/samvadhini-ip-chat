import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  startDiscovery: (port) => ipcRenderer.invoke('start-discovery', port),
  getDiscoveredDevices: () => ipcRenderer.invoke('get-discovered-devices'),
  getCurrentDevice: () => ipcRenderer.invoke('get-current-device')
})