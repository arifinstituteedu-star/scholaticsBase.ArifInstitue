const { contextBridge, ipcRenderer } = require('electron');

// Expose minimal, secure Electron APIs to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,

  // Promise-based native print (returns { ok, cancelled, reason })
  print: (options = {}) =>
    ipcRenderer.invoke('print-document', {
      silent: false,
      printBackground: true,
      color: true,
      ...options,
    }),

  // Raw PDF buffer generation via Electron printToPDF
  printToPDF: (options = {}) => ipcRenderer.invoke('print-to-pdf', options),

  // Native Windows Save As dialog + PDF generation
  savePDF: (options = {}) => ipcRenderer.invoke('save-pdf', options),

  // Dedicated Tabulation Sheet PDF saving (Downloads or custom location)
  saveTabulationPDFToDownloads: (options = {}) =>
    ipcRenderer.invoke('save-tabulation-pdf-downloads', options),

  saveTabulationPDFCustom: (options = {}) =>
    ipcRenderer.invoke('save-tabulation-pdf-custom', options),

  openSavedPDFFolder: (filePath) =>
    ipcRenderer.invoke('open-saved-pdf-folder', filePath),

  // Open generated HTML document (e.g. bulk marksheets) in a safe Electron print preview window
  printHtmlWindow: (html, title = 'ScholasticBase — Print Preview') =>
    ipcRenderer.invoke('open-print-html-window', { html, title }),

  // List available system printers
  getPrinters: () => ipcRenderer.invoke('get-printers'),

  // Safe diagnostic logging to userData/logs/scholasticbase.log
  log: (level, scope, message, meta) => {
    ipcRenderer.send('log-message', { level, scope, message, meta });
  },

  // Runtime info & log file location
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
});
