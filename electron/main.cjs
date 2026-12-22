const { app, BrowserWindow, shell, Menu, ipcMain, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// ─────────────────────────────────────────────────────────────
// REGISTER PRIVILEGED CUSTOM PROTOCOL (app://scholasticbase)
// Gives the packaged app a secure, deterministic, permanent origin
// so root-relative assets (/fonts/..., /greenfield_logo.png),
// localStorage, IndexedDB, and Firebase Auth persistence work
// reliably across restarts — with zero open TCP ports.
// ─────────────────────────────────────────────────────────────
const APP_SCHEME = 'app';
const APP_HOST = 'scholasticbase';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

// ─────────────────────────────────────────────────────────────
// DESKTOP DIAGNOSTIC FILE LOGGER
// Never logs passwords, tokens, or sensitive credentials.
// ─────────────────────────────────────────────────────────────
const LOG_DIR = path.join(app.getPath('userData'), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'scholasticbase.log');
const MAX_LOG_BYTES = 5 * 1024 * 1024; // 5 MB rotation

function sanitizeLogText(input) {
  if (input === null || input === undefined) return '';
  let text = typeof input === 'string' ? input : JSON.stringify(input);
  // Redact obvious sensitive fields
  text = text.replace(/("password"\s*:\s*")([^"]*)(")/gi, '$1[REDACTED]$3');
  text = text.replace(/("token"\s*:\s*")([^"]*)(")/gi, '$1[REDACTED]$3');
  text = text.replace(/("idToken"\s*:\s*")([^"]*)(")/gi, '$1[REDACTED]$3');
  return text.slice(0, 4000);
}

function writeLog(level, scope, message, meta) {
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    if (fs.existsSync(LOG_FILE)) {
      const stat = fs.statSync(LOG_FILE);
      if (stat.size > MAX_LOG_BYTES) {
        const backup = `${LOG_FILE}.old`;
        try {
          if (fs.existsSync(backup)) fs.unlinkSync(backup);
          fs.renameSync(LOG_FILE, backup);
        } catch {
          // ignore rotation errors
        }
      }
    }
    const ts = new Date().toISOString();
    const metaStr = meta !== undefined ? ` | ${sanitizeLogText(meta)}` : '';
    const line = `[${ts}] [${String(level).toUpperCase()}] [${scope}] ${sanitizeLogText(message)}${metaStr}\n`;
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch {
    // Logging must never crash the app
  }
}

// ─────────────────────────────────────────────────────────────
// MIME TYPES FOR LOCAL STATIC ASSET SERVING
// ─────────────────────────────────────────────────────────────
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

function getMimeType(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function getDistDir() {
  return path.join(__dirname, '../dist');
}

function getIconPath() {
  const icoPath = path.join(__dirname, '../public/appicon.ico');
  if (fs.existsSync(icoPath)) return icoPath;
  const distIcoPath = path.join(getDistDir(), 'appicon.ico');
  if (fs.existsSync(distIcoPath)) return distIcoPath;
  const pngPath = path.join(getDistDir(), 'appicon.png');
  return pngPath;
}

function resolveDistFilePath(requestUrl) {
  const distDir = path.resolve(getDistDir());
  let parsed;
  try {
    parsed = new URL(requestUrl);
  } catch {
    return path.join(distDir, 'index.html');
  }

  let pathname = decodeURIComponent(parsed.pathname || '/');
  if (pathname === '/' || pathname === '') {
    return path.join(distDir, 'index.html');
  }

  // Strip leading slashes and normalize to prevent path traversal
  const safeRelPath = path.normalize(pathname.replace(/^[/\\]+/, ''));
  const candidate = path.resolve(distDir, safeRelPath);

  if (!candidate.startsWith(distDir + path.sep) && candidate !== distDir) {
    return path.join(distDir, 'index.html');
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  // SPA fallback for client-side routes without file extensions
  if (!path.extname(candidate)) {
    return path.join(distDir, 'index.html');
  }

  return candidate;
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const targetFile = resolveDistFilePath(request.url);
      if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
        writeLog('warn', 'Protocol', `Asset not found: ${request.url} -> ${targetFile}`);
        return new Response('Not Found', { status: 404 });
      }

      const data = await fs.promises.readFile(targetFile);
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': getMimeType(targetFile),
          'Cache-Control': targetFile.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
        },
      });
    } catch (err) {
      writeLog('error', 'Protocol', `Failed serving ${request.url}`, err.message);
      return new Response('Internal Server Error', { status: 500 });
    }
  });
}

// ─────────────────────────────────────────────────────────────
// WINDOW MANAGEMENT & SINGLE INSTANCE LOCK
// ─────────────────────────────────────────────────────────────
let mainWindow = null;
let isPrintingInProgress = false;
let isPdfSaveInProgress = false;
const savedPdfPaths = new Set();
const childPrintWindows = new Set();

const isDevMode = !app.isPackaged && process.env.ELECTRON_DEV_URL;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: 'ScholasticBase',
    icon: getIconPath(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      sandbox: true,
      plugins: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    backgroundColor: '#064E3B',
    show: false,
  });

  const startUrl = isDevMode ? process.env.ELECTRON_DEV_URL : `${APP_ORIGIN}/`;
  writeLog('info', 'Startup', `Loading application URL: ${startUrl} (packaged=${app.isPackaged}, electron=${process.versions.electron})`);
  mainWindow.loadURL(startUrl);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    writeLog('error', 'Navigation', `did-fail-load ${errorCode}: ${errorDescription}`, validatedURL);
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    writeLog('error', 'Renderer', 'Render process gone', details);
  });

  // Secure external link handling
  mainWindow.webContents.setWindowOpenHandler(({ url: openUrl }) => {
    if (!openUrl || openUrl === 'about:blank' || openUrl.startsWith('blob:')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          title: 'ScholasticBase — Print Preview',
          icon: getIconPath(),
          width: 980,
          height: 760,
          autoHideMenuBar: true,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            plugins: true,
            preload: path.join(__dirname, 'preload.cjs'),
          },
        },
      };
    }

    if (openUrl.startsWith('http://') || openUrl.startsWith('https://')) {
      try {
        const parsed = new URL(openUrl);
        if (isDevMode && parsed.origin === new URL(process.env.ELECTRON_DEV_URL).origin) {
          return { action: 'allow' };
        }
      } catch {
        // fall through to external open
      }
      shell.openExternal(openUrl).catch((err) => {
        writeLog('warn', 'Shell', `Failed to open external URL: ${openUrl}`, err.message);
      });
      return { action: 'deny' };
    }

    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    writeLog('info', 'Window', 'Main window closed');
    mainWindow = null;
  });
}

// ─────────────────────────────────────────────────────────────
// SAFE PRINT & PDF HELPERS (ELECTRON 43 COMPATIBLE)
// ─────────────────────────────────────────────────────────────
function normalizePageSize(pageSize) {
  if (!pageSize) return 'A4';
  if (typeof pageSize === 'string') {
    const allowed = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'Legal', 'Letter', 'Tabloid'];
    const matched = allowed.find((s) => s.toLowerCase() === pageSize.toLowerCase());
    return matched || 'A4';
  }
  if (typeof pageSize === 'object' && pageSize.width && pageSize.height) {
    return pageSize;
  }
  return 'A4';
}

function normalizePrintMargins(margin) {
  if (!margin) return { marginType: 'default' };
  if (typeof margin === 'object') {
    const allowedTypes = ['default', 'none', 'printableArea', 'custom'];
    const marginType = allowedTypes.includes(margin.marginType) ? margin.marginType : 'default';
    if (marginType === 'custom') {
      return {
        marginType: 'custom',
        top: Number(margin.top) || 0,
        bottom: Number(margin.bottom) || 0,
        left: Number(margin.left) || 0,
        right: Number(margin.right) || 0,
      };
    }
    return { marginType };
  }
  return { marginType: 'default' };
}

function mmToInches(mm) {
  const value = Number(mm);
  if (!Number.isFinite(value) || value < 0) return 0;
  return Number((value / 25.4).toFixed(4));
}

function normalizePdfMargins(margins, marginsMm) {
  // Modern Electron printToPDF API (marginsType was removed in Electron 25+)
  if (marginsMm && typeof marginsMm === 'object') {
    return {
      top: mmToInches(marginsMm.top),
      bottom: mmToInches(marginsMm.bottom),
      left: mmToInches(marginsMm.left),
      right: mmToInches(marginsMm.right),
    };
  }
  if (margins && typeof margins === 'object') {
    const allowedTypes = ['default', 'none', 'printableArea'];
    if (margins.marginType && allowedTypes.includes(margins.marginType)) {
      return { marginType: margins.marginType };
    }
    if (
      typeof margins.top === 'number' ||
      typeof margins.bottom === 'number' ||
      typeof margins.left === 'number' ||
      typeof margins.right === 'number'
    ) {
      return {
        top: typeof margins.top === 'number' && Number.isFinite(margins.top) ? Math.max(0, margins.top) : 0.2,
        bottom: typeof margins.bottom === 'number' && Number.isFinite(margins.bottom) ? Math.max(0, margins.bottom) : 0.2,
        left: typeof margins.left === 'number' && Number.isFinite(margins.left) ? Math.max(0, margins.left) : 0.2,
        right: typeof margins.right === 'number' && Number.isFinite(margins.right) ? Math.max(0, margins.right) : 0.2,
      };
    }
  }
  return {
    top: 0.16,
    bottom: 0.16,
    left: 0.16,
    right: 0.16,
  };
}

function performNativePrint(targetWin, options = {}) {
  return new Promise((resolve) => {
    if (!targetWin || targetWin.isDestroyed() || !targetWin.webContents || targetWin.webContents.isDestroyed()) {
      const msg = 'No active window available for printing.';
      writeLog('error', 'Print', msg);
      resolve({ ok: false, cancelled: false, reason: msg });
      return;
    }

    if (isPrintingInProgress) {
      writeLog('warn', 'Print', 'Ignored duplicate print request while a print dialog is already open.');
      resolve({ ok: false, cancelled: true, reason: 'Print already in progress' });
      return;
    }

    isPrintingInProgress = true;

    const printOptions = {
      silent: Boolean(options.silent),
      printBackground: options.printBackground !== false,
      color: options.color !== false,
      landscape: Boolean(options.landscape),
      pageSize: normalizePageSize(options.pageSize),
      margins: normalizePrintMargins(options.margins || options.margin),
      ...(options.deviceName ? { deviceName: String(options.deviceName) } : {}),
      ...(options.copies ? { copies: Math.max(1, Number(options.copies) || 1) } : {}),
      ...(options.scaleFactor ? { scaleFactor: Number(options.scaleFactor) } : {}),
    };

    writeLog('info', 'Print', 'Opening native print dialog', printOptions);

    try {
      targetWin.webContents.print(printOptions, (success, failureReason) => {
        isPrintingInProgress = false;
        const reasonStr = String(failureReason || '');
        const isCancelled = !success && (
          reasonStr.toLowerCase().includes('cancel') ||
          reasonStr === ''
        );

        if (success) {
          writeLog('info', 'Print', 'Native print completed successfully');
          resolve({ ok: true, cancelled: false, reason: '' });
        } else if (isCancelled) {
          writeLog('info', 'Print', 'Native print cancelled by user', reasonStr || 'cancelled');
          resolve({ ok: false, cancelled: true, reason: reasonStr || 'cancelled' });
        } else {
          writeLog('error', 'Print', 'Native print failed', reasonStr);
          resolve({ ok: false, cancelled: false, reason: reasonStr || 'Unknown print error' });
        }
      });
    } catch (err) {
      isPrintingInProgress = false;
      writeLog('error', 'Print', 'Exception invoking webContents.print()', err.message);
      resolve({ ok: false, cancelled: false, reason: err.message });
    }
  });
}

function sanitizePdfFilename(rawName, fallback = 'Tabulation_Sheet.pdf') {
  const cleaned = String(rawName || fallback)
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '')
    .trim();
  const base = cleaned || fallback.replace(/\.pdf$/i, '');
  const withoutExt = base.toLowerCase().endsWith('.pdf') ? base.slice(0, -4) : base;
  const limited = withoutExt.slice(0, 180) || 'Tabulation_Sheet';
  return `${limited}.pdf`;
}

function resolveUniqueFilePath(dirPath, filename) {
  const ext = path.extname(filename) || '.pdf';
  const stem = path.basename(filename, ext);
  let candidate = path.join(dirPath, `${stem}${ext}`);
  let counter = 1;
  while (fs.existsSync(candidate) && counter < 1000) {
    candidate = path.join(dirPath, `${stem} (${counter})${ext}`);
    counter += 1;
  }
  return candidate;
}

function validateSenderWindow(event) {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win || win.isDestroyed() || !win.webContents || win.webContents.isDestroyed()) {
    return null;
  }
  if (win !== mainWindow && !childPrintWindows.has(win)) {
    writeLog('warn', 'Security', 'Rejected IPC call from unrecognized window');
    return null;
  }
  return win;
}

function trackSavedPdfPath(filePath) {
  if (!filePath || typeof filePath !== 'string') return;
  const normalized = path.resolve(filePath);
  savedPdfPaths.add(normalized);
  if (savedPdfPaths.size > 50) {
    const first = savedPdfPaths.values().next().value;
    if (first) savedPdfPaths.delete(first);
  }
}

async function generatePdfBuffer(targetWin, options = {}) {
  if (!targetWin || targetWin.isDestroyed() || !targetWin.webContents || targetWin.webContents.isDestroyed()) {
    throw new Error('No active window available for PDF export');
  }

  const pdfOptions = {
    printBackground: options.printBackground !== false,
    preferCSSPageSize: options.preferCSSPageSize !== false,
    landscape: Boolean(options.landscape),
    pageSize: normalizePageSize(options.pageSize),
    margins: normalizePdfMargins(options.margins, options.marginsMm),
    generateDocumentOutline: false,
    generateTaggedPDF: false,
    ...(typeof options.scale === 'number' && Number.isFinite(options.scale) && options.scale > 0
      ? { scale: Math.min(2, Math.max(0.1, options.scale)) }
      : {}),
    ...(typeof options.pageRanges === 'string' && options.pageRanges.trim()
      ? { pageRanges: options.pageRanges.trim() }
      : {}),
    ...(options.displayHeaderFooter ? { displayHeaderFooter: true } : {}),
  };

  writeLog('info', 'PDF', 'Generating PDF via webContents.printToPDF', pdfOptions);
  const buffer = await targetWin.webContents.printToPDF(pdfOptions);
  writeLog('info', 'PDF', `PDF generated successfully (${buffer.length} bytes)`);
  return buffer;
}

// ─────────────────────────────────────────────────────────────
// IPC HANDLERS
// ─────────────────────────────────────────────────────────────

// Backwards-compatible fire-and-forget print channel
ipcMain.on('print-window', async (event, options = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  await performNativePrint(win, options);
});

// Preferred promise-based print channel (reports ok / cancelled / reason)
ipcMain.handle('print-document', async (event, options = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  return await performNativePrint(win, options);
});

// Returns raw PDF Uint8Array/Buffer
ipcMain.handle('print-to-pdf', async (event, options = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  try {
    return await generatePdfBuffer(win, options);
  } catch (err) {
    writeLog('error', 'PDF', 'print-to-pdf failed', err.message);
    throw err;
  }
});

// Native Save As PDF dialog + file write (general documents, marksheets, menu shortcut)
ipcMain.handle('save-pdf', async (event, options = {}) => {
  const win = validateSenderWindow(event);
  if (!win) {
    return { ok: false, cancelled: false, reason: 'No authorized active window available' };
  }

  if (isPdfSaveInProgress) {
    return { ok: false, cancelled: false, reason: 'A PDF is already being generated. Please wait.' };
  }

  isPdfSaveInProgress = true;
  try {
    const downloadsDir = app.getPath('downloads');
    const ensuredName = sanitizePdfFilename(options.filename, 'ScholasticBase_Document.pdf');
    const defaultPath = path.join(downloadsDir, ensuredName);

    const saveResult = await dialog.showSaveDialog(win, {
      title: options.dialogTitle || 'Save PDF Document',
      defaultPath,
      buttonLabel: 'Save PDF',
      filters: [{ name: 'PDF Documents (*.pdf)', extensions: ['pdf'] }],
      properties: ['showOverwriteConfirmation', 'createDirectory'],
    });

    if (saveResult.canceled || !saveResult.filePath) {
      writeLog('info', 'PDF', 'Save PDF dialog cancelled by user');
      return { ok: false, cancelled: true, reason: 'cancelled' };
    }

    const chosenPath = saveResult.filePath.toLowerCase().endsWith('.pdf')
      ? saveResult.filePath
      : `${saveResult.filePath}.pdf`;

    const pdfBuffer = await generatePdfBuffer(win, options);
    if (win.isDestroyed()) {
      return { ok: false, cancelled: false, reason: 'Window was closed before the PDF could be saved.' };
    }

    await fs.promises.writeFile(chosenPath, pdfBuffer);
    trackSavedPdfPath(chosenPath);

    const savedFileName = path.basename(chosenPath);
    writeLog('info', 'PDF', `Saved PDF to disk: ${chosenPath} (${pdfBuffer.length} bytes)`);
    return {
      ok: true,
      cancelled: false,
      filePath: chosenPath,
      fileName: savedFileName,
      bytes: pdfBuffer.length,
    };
  } catch (err) {
    writeLog('error', 'PDF', 'save-pdf failed', err.message);
    return { ok: false, cancelled: false, reason: err.message || 'Failed to save PDF.' };
  } finally {
    isPdfSaveInProgress = false;
  }
});

// Dedicated Tabulation Sheet PDF: Save directly to user's Downloads folder (never overwrites silently)
ipcMain.handle('save-tabulation-pdf-downloads', async (event, options = {}) => {
  const win = validateSenderWindow(event);
  if (!win) {
    return { ok: false, cancelled: false, reason: 'No authorized active window available' };
  }

  if (isPdfSaveInProgress) {
    return { ok: false, cancelled: false, reason: 'A PDF is already being generated. Please wait.' };
  }

  isPdfSaveInProgress = true;
  try {
    const downloadsDir = app.getPath('downloads');
    if (!downloadsDir || !fs.existsSync(downloadsDir)) {
      await fs.promises.mkdir(downloadsDir, { recursive: true });
    }

    const ensuredName = sanitizePdfFilename(options.filename, 'Tabulation_Sheet.pdf');
    const targetPath = resolveUniqueFilePath(downloadsDir, ensuredName);

    const pdfOptions = {
      printBackground: options.printBackground !== false,
      preferCSSPageSize: options.preferCSSPageSize !== false,
      landscape: options.landscape !== false,
      pageSize: normalizePageSize(options.pageSize || 'A4'),
      margins: options.margins,
      marginsMm: options.marginsMm,
      scale: options.scale,
      pageRanges: options.pageRanges,
      displayHeaderFooter: options.displayHeaderFooter,
    };

    const pdfBuffer = await generatePdfBuffer(win, pdfOptions);
    if (win.isDestroyed()) {
      return { ok: false, cancelled: false, reason: 'Window was closed before the PDF could be saved.' };
    }

    await fs.promises.writeFile(targetPath, pdfBuffer);
    trackSavedPdfPath(targetPath);

    const savedFileName = path.basename(targetPath);
    writeLog('info', 'PDF', `Saved Tabulation PDF to Downloads: ${targetPath} (${pdfBuffer.length} bytes)`);
    return {
      ok: true,
      cancelled: false,
      filePath: targetPath,
      fileName: savedFileName,
      bytes: pdfBuffer.length,
    };
  } catch (err) {
    writeLog('error', 'PDF', 'save-tabulation-pdf-downloads failed', err.message);
    return { ok: false, cancelled: false, reason: err.message || 'Failed to save PDF to Downloads.' };
  } finally {
    isPdfSaveInProgress = false;
  }
});

// Dedicated Tabulation Sheet PDF: Choose custom save location via native Windows Save As dialog
ipcMain.handle('save-tabulation-pdf-custom', async (event, options = {}) => {
  const win = validateSenderWindow(event);
  if (!win) {
    return { ok: false, cancelled: false, reason: 'No authorized active window available' };
  }

  if (isPdfSaveInProgress) {
    return { ok: false, cancelled: false, reason: 'A PDF is already being generated. Please wait.' };
  }

  isPdfSaveInProgress = true;
  try {
    const downloadsDir = app.getPath('downloads');
    const ensuredName = sanitizePdfFilename(options.filename, 'Tabulation_Sheet.pdf');
    const defaultPath = path.join(downloadsDir, ensuredName);

    const saveResult = await dialog.showSaveDialog(win, {
      title: options.dialogTitle || 'Save Tabulation Sheet as PDF',
      defaultPath,
      buttonLabel: 'Save PDF',
      filters: [{ name: 'PDF Documents (*.pdf)', extensions: ['pdf'] }],
      properties: ['showOverwriteConfirmation', 'createDirectory'],
    });

    if (saveResult.canceled || !saveResult.filePath) {
      writeLog('info', 'PDF', 'Save Tabulation PDF dialog cancelled by user');
      return { ok: false, cancelled: true, reason: 'cancelled' };
    }

    const chosenPath = saveResult.filePath.toLowerCase().endsWith('.pdf')
      ? saveResult.filePath
      : `${saveResult.filePath}.pdf`;

    const pdfOptions = {
      printBackground: options.printBackground !== false,
      preferCSSPageSize: options.preferCSSPageSize !== false,
      landscape: options.landscape !== false,
      pageSize: normalizePageSize(options.pageSize || 'A4'),
      margins: options.margins,
      marginsMm: options.marginsMm,
      scale: options.scale,
      pageRanges: options.pageRanges,
      displayHeaderFooter: options.displayHeaderFooter,
    };

    const pdfBuffer = await generatePdfBuffer(win, pdfOptions);
    if (win.isDestroyed()) {
      return { ok: false, cancelled: false, reason: 'Window was closed before the PDF could be saved.' };
    }

    await fs.promises.writeFile(chosenPath, pdfBuffer);
    trackSavedPdfPath(chosenPath);

    const savedFileName = path.basename(chosenPath);
    writeLog('info', 'PDF', `Saved Tabulation PDF to custom path: ${chosenPath} (${pdfBuffer.length} bytes)`);
    return {
      ok: true,
      cancelled: false,
      filePath: chosenPath,
      fileName: savedFileName,
      bytes: pdfBuffer.length,
    };
  } catch (err) {
    writeLog('error', 'PDF', 'save-tabulation-pdf-custom failed', err.message);
    return { ok: false, cancelled: false, reason: err.message || 'Failed to save PDF.' };
  } finally {
    isPdfSaveInProgress = false;
  }
});

// Securely reveal a previously saved PDF inside Windows Explorer (only paths written by main process)
ipcMain.handle('open-saved-pdf-folder', async (event, filePath) => {
  const win = validateSenderWindow(event);
  if (!win) {
    return { ok: false, reason: 'Unauthorized window' };
  }
  if (!filePath || typeof filePath !== 'string') {
    return { ok: false, reason: 'Invalid file path' };
  }
  const normalized = path.resolve(filePath);
  if (!savedPdfPaths.has(normalized)) {
    writeLog('warn', 'Security', 'Rejected open-saved-pdf-folder for untracked path', normalized);
    return { ok: false, reason: 'Requested file path is not authorized.' };
  }
  if (!fs.existsSync(normalized)) {
    return { ok: false, reason: 'Saved PDF file could not be found.' };
  }
  shell.showItemInFolder(normalized);
  return { ok: true };
});

// Safely open a configured Electron child window for generated HTML print previews (e.g. bulk marksheets)
ipcMain.handle('open-print-html-window', async (_event, payload = {}) => {
  const { html = '', title = 'ScholasticBase — Print Preview' } = payload;
  if (!html || typeof html !== 'string') {
    return { ok: false, reason: 'Empty HTML content' };
  }

  const previewWin = new BrowserWindow({
    title,
    icon: getIconPath(),
    width: 1024,
    height: 780,
    minWidth: 720,
    minHeight: 540,
    autoHideMenuBar: true,
    parent: mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      plugins: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    backgroundColor: '#f8fafc',
    show: false,
  });

  childPrintWindows.add(previewWin);
  previewWin.on('closed', () => {
    childPrintWindows.delete(previewWin);
  });

  // Ensure <base href="app://scholasticbase/"> so Bengali fonts and logos resolve inside the preview
  const baseTag = `<base href="${APP_ORIGIN}/">`;
  const finalHtml = /<head[^>]*>/i.test(html)
    ? html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
    : `<!DOCTYPE html><html><head>${baseTag}</head><body>${html}</body></html>`;

  const tempDir = path.join(app.getPath('temp'), 'scholasticbase-print');
  try {
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    const tempFile = path.join(tempDir, `preview-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
    await fs.promises.writeFile(tempFile, finalHtml, 'utf8');

    previewWin.on('closed', () => {
      fs.promises.unlink(tempFile).catch(() => {});
    });

    await previewWin.loadURL(pathToFileURL(tempFile).href);
    if (!previewWin.isDestroyed()) {
      previewWin.show();
      previewWin.focus();
    }
    writeLog('info', 'PrintPreview', `Opened HTML print preview window: ${title}`);
    return { ok: true };
  } catch (err) {
    writeLog('error', 'PrintPreview', 'Failed opening HTML print preview window', err.message);
    if (!previewWin.isDestroyed()) previewWin.close();
    return { ok: false, reason: err.message };
  }
});

// List available Windows printers
ipcMain.handle('get-printers', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  if (!win || win.isDestroyed()) return [];
  try {
    if (typeof win.webContents.getPrintersAsync === 'function') {
      return await win.webContents.getPrintersAsync();
    }
    return [];
  } catch (err) {
    writeLog('error', 'Print', 'get-printers failed', err.message);
    return [];
  }
});

// Renderer -> Desktop log bridge
ipcMain.on('log-message', (_event, payload = {}) => {
  const { level = 'info', scope = 'Renderer', message = '', meta } = payload;
  writeLog(level, scope, message, meta);
});

// App diagnostic metadata
ipcMain.handle('get-app-info', () => ({
  name: app.getName(),
  version: app.getVersion(),
  electronVersion: process.versions.electron,
  chromeVersion: process.versions.chrome,
  nodeVersion: process.versions.node,
  platform: process.platform,
  isPackaged: app.isPackaged,
  origin: APP_ORIGIN,
  logFile: LOG_FILE,
}));

// ─────────────────────────────────────────────────────────────
// APPLICATION MENU
// ─────────────────────────────────────────────────────────────
function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Print Document...',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            const focused = BrowserWindow.getFocusedWindow() || mainWindow;
            if (focused && !focused.isDestroyed()) {
              // Invoke renderer's window.print() so beforeprint/afterprint & font-loading run
              focused.webContents.executeJavaScript('window.print()').catch((err) => {
                writeLog('warn', 'Menu', 'Menu print fallback triggered', err.message);
                performNativePrint(focused, { printBackground: true });
              });
            }
          },
        },
        {
          label: 'Save Page as PDF...',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: async () => {
            const focused = BrowserWindow.getFocusedWindow() || mainWindow;
            if (focused && !focused.isDestroyed()) {
              await focused.webContents.executeJavaScript(
                'window.electronAPI && window.electronAPI.savePDF ? window.electronAPI.savePDF({ filename: "ScholasticBase_Document.pdf" }) : null'
              ).catch(() => {});
            }
          },
        },
        { type: 'separator' },
        {
          label: 'Open Diagnostic Log Folder',
          click: () => {
            if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
            shell.openPath(LOG_DIR).catch(() => {});
          },
        },
        { type: 'separator' },
        { label: 'Exit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: 'Force Reload', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: 'Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', role: 'zoomIn' },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { label: 'Reset Zoom', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        ...(!app.isPackaged ? [{ type: 'separator' }, { role: 'toggleDevTools' }] : []),
      ],
    },
    {
      label: 'Window',
      submenu: [
        { label: 'Minimize', accelerator: 'CmdOrCtrl+M', role: 'minimize' },
        { label: 'Close', accelerator: 'CmdOrCtrl+W', role: 'close' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// ─────────────────────────────────────────────────────────────
// APP LIFECYCLE
// ─────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  app.setAppUserModelId('com.scholasticbase.app');
  writeLog('info', 'Startup', 'ScholasticBase Desktop starting up');
  registerAppProtocol();
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  writeLog('info', 'Shutdown', 'ScholasticBase Desktop shutting down');
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
