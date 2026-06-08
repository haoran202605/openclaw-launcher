const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // System
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  installOpenclaw: () => ipcRenderer.invoke('install-openclaw'),
  uninstallOpenclaw: () => ipcRenderer.invoke('uninstall-openclaw'),
  runOpenclawCmd: (args) => ipcRenderer.invoke('run-openclaw-cmd', args),
  onInstallProgress: (cb) => ipcRenderer.on('install-progress', (_, msg) => cb(msg)),

  // Gateway
  gatewayStatus: () => ipcRenderer.invoke('gateway-status'),
  gatewayStart: () => ipcRenderer.invoke('gateway-start'),
  gatewayStop: () => ipcRenderer.invoke('gateway-stop'),
  gatewayRestart: () => ipcRenderer.invoke('gateway-restart'),

  // Config
  readConfig: () => ipcRenderer.invoke('read-config'),
  saveConfig: (data) => ipcRenderer.invoke('save-config', data),
  getConfigDir: () => ipcRenderer.invoke('get-config-dir'),
  listConfigFiles: () => ipcRenderer.invoke('list-config-files'),
  readFile: (path) => ipcRenderer.invoke('read-file', path),
  writeFile: (data) => ipcRenderer.invoke('write-file', data),

  // API Keys
  getApiKeys: () => ipcRenderer.invoke('get-api-keys'),
  setApiKey: (name, value) => ipcRenderer.invoke('set-api-key', { name, value }),
  removeApiKey: (name) => ipcRenderer.invoke('remove-api-key', name),

  // Tasks
  getTasks: () => ipcRenderer.invoke('get-tasks'),
  runTask: (id) => ipcRenderer.invoke('run-task', id),

  // Shell
  openFolder: (path) => ipcRenderer.invoke('open-folder', path),
  openUrl: (url) => ipcRenderer.invoke('open-url', url),
});