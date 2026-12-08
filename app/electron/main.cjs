// Experimental Electron desktop shell for zmNinjaNg.
//
// Purpose: run the existing React app on Chromium (the same engine as Windows
// WebView2 and the web build) instead of the system WebKit that Tauri uses on
// macOS and Linux, to compare MJPEG memory behavior. The renderer is detected
// as a plain web page (no Tauri/Capacitor runtime), so it uses the browser
// <img src> streaming path. no Rust reader, no cache purge, no auto-restart.

const { app, BrowserWindow, Menu, nativeImage, net, ipcMain, session, shell, safeStorage, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { isBoundsVisible, loadWindowState, saveWindowState } = require('./window-state.cjs');

// Lift Chromium's default 6-connection-per-origin cap so Montage views with
// many MJPEG tiles aren't bottlenecked. Each MJPEG stream holds an HTTP/1.1
// connection open for as long as the tile is on screen; 6 monitors saturates
// the pool and starves the rest of the app. Must be set before app.whenReady().
app.commandLine.appendSwitch('max-connections-per-host', '32');

// Whether to trust self-signed/invalid TLS certificates. Secure default: reject
// until the renderer enables it during bootstrap, gated on the per-profile
// allowSelfSignedCerts setting (see src/lib/ssl-trust.ts applySSLTrustSetting).
let trustSelfSigned = false;

// Native HTTP from the main process, bridged to the renderer over IPC (see
// electron/preload.cjs). This mirrors the Tauri build, which performs requests
// in its Rust core: running outside the renderer avoids CORS, and the cert
// handling in app.whenReady lets self-signed ZoneMinder servers work.
ipcMain.handle('http:request', async (_event, req) => {
  const { url, method, headers, body, responseType, timeoutMs } = req;
  const controller = new AbortController();
  // A per-request timeout aborts the underlying net.fetch so the socket is freed
  // (the renderer's own timeout signal can't reach across IPC to cancel it).
  let timedOut = false;
  const timer = timeoutMs
    ? setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs)
    : null;
  try {
    const response = await net.fetch(url, {
      method,
      headers,
      body: body ?? undefined,
      signal: controller.signal,
    });
    const responseHeaders = {};
    response.headers.forEach((value, key) => { responseHeaders[key] = value; });
    const isBinary =
      responseType === 'blob' || responseType === 'arraybuffer' || responseType === 'base64';
    let bodyText;
    let bodyBase64;
    if (isBinary) {
      bodyBase64 = Buffer.from(await response.arrayBuffer()).toString('base64');
    } else {
      bodyText = await response.text();
    }
    return {
      ok: true,
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      bodyText,
      bodyBase64,
    };
  } catch (err) {
    // A timeout abort is expected control flow, and a transport failure (DNS,
    // connection refused, TLS) is a normal HTTP outcome, not a handler bug.
    // Return both as a structured failure so Electron does not log them as
    // unhandled ipcMain.handle rejections. adapter-electron.ts rebuilds the
    // thrown Error from this envelope, preserving the name.
    const isAbort = timedOut || (err && err.name === 'AbortError');
    return {
      ok: false,
      error: {
        name: isAbort ? 'AbortError' : (err && err.name) || 'Error',
        message: isAbort && timedOut
          ? `Request timed out after ${timeoutMs}ms`
          : (err && err.message) || String(err),
      },
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
});

// Renderer toggles self-signed cert trust to match the per-profile setting.
ipcMain.handle('ssl:set-trust', (_event, enabled) => {
  trustSelfSigned = !!enabled;
  return true;
});

// OS-backed secret encryption (Keychain on macOS, libsecret on Linux, DPAPI on
// Windows). The renderer stores the returned base64 blob; the encryption key is
// held by the OS, so unlike the web-crypto path the key is not co-located with
// the ciphertext. Used by lib/secureStorage.ts on Electron for the ZM password
// and refresh token.
ipcMain.handle('secure:available', () => {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
});
ipcMain.handle('secure:encrypt', (_event, plaintext) => {
  if (typeof plaintext !== 'string' || !safeStorage.isEncryptionAvailable()) return null;
  try {
    return safeStorage.encryptString(plaintext).toString('base64');
  } catch {
    return null;
  }
});
ipcMain.handle('secure:decrypt', (_event, base64) => {
  if (typeof base64 !== 'string' || !safeStorage.isEncryptionAvailable()) return null;
  try {
    return safeStorage.decryptString(Buffer.from(base64, 'base64'));
  } catch {
    return null;
  }
});

// Read-only, no args: the base app-data directory (Chromium's Cache API and
// IndexedDB storage for this app live under it). Bridged to the renderer via
// electron/preload.cjs's `electronPaths.getUserDataPath` for the on-device
// assistant's storage-info display (src/lib/assistant/model-storage.ts).
ipcMain.handle('app:user-data-path', () => app.getPath('userData'));

// Desktop log file (refs #627). The renderer's ElectronLogFileStore
// (src/lib/log-file/electron.ts) sends already-redacted NDJSON lines; this
// process owns the file. The path is fixed under userData and never comes from
// the renderer. Cap and retain mirror LOG_FILE_MAX_ENTRIES and
// LOG_FILE_TRUNCATE_RETAIN in src/lib/log-file/types.ts (this file is
// CommonJS and cannot import them).
const LOG_FILE_NAME = 'zmninja-ng.log';
const LOG_FILE_MAX_ENTRIES = 10000;
const LOG_FILE_TRUNCATE_RETAIN = 5000;
const logFilePath = () => path.join(app.getPath('userData'), LOG_FILE_NAME);
// Lazily counted from disk on the first append so a restart keeps the cap.
let logEntryCount = null;
const readLogLines = () => {
  try {
    return fs.readFileSync(logFilePath(), 'utf8').split('\n').filter(Boolean);
  } catch {
    return [];
  }
};

ipcMain.handle('logfile:append', (_event, lines) => {
  // Trust boundary: only an array of single-line strings is written.
  if (!Array.isArray(lines) || lines.some((l) => typeof l !== 'string' || l.includes('\n'))) {
    return false;
  }
  if (lines.length === 0) return true;
  try {
    const file = logFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (logEntryCount === null) logEntryCount = readLogLines().length;
    fs.appendFileSync(file, lines.join('\n') + '\n');
    logEntryCount += lines.length;
    if (logEntryCount > LOG_FILE_MAX_ENTRIES) {
      const kept = readLogLines().slice(-LOG_FILE_TRUNCATE_RETAIN);
      fs.writeFileSync(file, kept.join('\n') + '\n');
      logEntryCount = kept.length;
    }
    return true;
  } catch {
    return false;
  }
});
ipcMain.handle('logfile:read', () => {
  try {
    return fs.readFileSync(logFilePath(), 'utf8');
  } catch {
    return '';
  }
});
ipcMain.handle('logfile:truncate', () => {
  try {
    fs.writeFileSync(logFilePath(), '');
    logEntryCount = 0;
    return true;
  } catch {
    return false;
  }
});
ipcMain.handle('logfile:path', () => logFilePath());

// App icon so the desktop shell shows the zmNinjaNg logo instead of the
// default Electron logo (window, taskbar, and macOS dock).
const ICON_PATH = path.join(__dirname, 'icons', 'icon.png');

// The renderer fetches the user's ZoneMinder server, which generally does not
// send CORS headers, so same-origin enforcement is disabled (this is a desktop
// client hitting a user-configured server, like the Capacitor builds).
// This is an experiment shell, not a hardened production build.
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

// Persist the window size/position so it reopens where the user left it (refs
// #195). Wayland ignores programmatic placement, so position only restores on
// X11/macOS/Windows; the size restores everywhere.
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');

function createWindow() {
  const saved = loadWindowState(stateFile());
  const useSavedPosition =
    saved && isBoundsVisible(saved, screen.getAllDisplays());

  const win = new BrowserWindow({
    width: saved?.width || 1280,
    height: saved?.height || 800,
    ...(useSavedPosition ? { x: saved.x, y: saved.y } : {}),
    title: 'zmNinjaNg',
    icon: ICON_PATH,
    backgroundColor: '#0b0f14',
    // Avoid a black/blank flash on launch: stay hidden until the first paint.
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      // Allow cross-origin requests to the ZoneMinder server and mixed content.
      webSecurity: false,
    },
  });

  if (saved?.isMaximized) win.maximize();

  // Save bounds on change (debounced) and at close. getNormalBounds() reports the
  // un-maximized size, so maximizing does not overwrite the restore size.
  let saveTimer = null;
  const persist = () => {
    if (win.isDestroyed()) return;
    saveWindowState(stateFile(), { ...win.getNormalBounds(), isMaximized: win.isMaximized() });
  };
  const persistDebounced = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 500);
  };
  win.on('resize', persistDebounced);
  win.on('move', persistDebounced);
  win.on('close', () => {
    if (saveTimer) clearTimeout(saveTimer);
    persist();
  });

  // Reveal once content is ready. ready-to-show can fail to fire on some
  // Wayland/GPU setups, leaving the window hidden even though the app loaded,
  // so also reveal on did-finish-load and a timeout fallback.
  const reveal = () => { if (!win.isDestroyed() && !win.isVisible()) win.show(); };
  win.once('ready-to-show', reveal);
  win.webContents.once('did-finish-load', reveal);
  setTimeout(reveal, 4000);

  win.webContents.on('did-fail-load', (_event, code, desc, url) => {
    console.error(`did-fail-load ${code} ${desc} ${url}`);
    reveal();
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error(`render-process-gone ${JSON.stringify(details)}`);
  });

  // Right-click context menu with Inspect Element (DevTools no longer opens
  // automatically; this is how you reach it on demand).
  win.webContents.on('context-menu', (_event, params) => {
    Menu.buildFromTemplate([
      { role: 'cut', enabled: params.editFlags.canCut },
      { role: 'copy', enabled: params.editFlags.canCopy },
      { role: 'paste', enabled: params.editFlags.canPaste },
      { type: 'separator' },
      { role: 'reload' },
      {
        label: 'Inspect Element',
        click: () => win.webContents.inspectElement(params.x, params.y),
      },
    ]).popup({ window: win });
  });

  // Open external links (http/https that aren't our app) in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  if (DEV_SERVER_URL) {
    win.loadURL(DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Accept self-signed certificates only when the active profile allows it.
// Known gap vs the native builds: when enabled this trusts any cert for any
// host (no TOFU fingerprint pinning), because the Electron shell has no
// cert-fetch/pin path (getServerCertFingerprint is native-only). Tracked as a
// hardening item for this experimental shell; do not promote to a production
// desktop build without fingerprint pinning here.
app.on('certificate-error', (event, _webContents, _url, _error, _cert, callback) => {
  if (trustSelfSigned) {
    event.preventDefault();
    callback(true);
  }
  // else: do NOT preventDefault -> Chromium rejects the invalid cert (default).
});

// One instance per userData. A second one cannot open Chromium's localStorage
// database while the first holds its lock, and Chromium then deletes and
// recreates it, wiping every saved profile and setting (refs #572).
const hasInstanceLock = app.requestSingleInstanceLock();
if (!hasInstanceLock) app.quit();

app.on('second-instance', () => {
  // macOS keeps the app running with no window after the last one closes.
  const [win] = BrowserWindow.getAllWindows();
  if (!win) {
    createWindow();
    return;
  }
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  // A second instance is quitting; opening a window would touch storage.
  if (!hasInstanceLock) return;

  // Trust self-signed certs for main-process net requests too. The
  // certificate-error handler above only covers renderer loads; net.fetch (used
  // by the http:request bridge) is verified via the session, so gate it on the
  // same flag so self-signed ZoneMinder servers work like they do in the renderer.
  session.defaultSession.setCertificateVerifyProc((_request, callback) => {
    // 0 = force-trust; -3 = use Chromium's default verification (rejects self-signed).
    callback(trustSelfSigned ? 0 : -3);
  });

  // macOS dock shows the default Electron icon when launched via the electron
  // binary (dev/start). Packaged builds get the icon from electron-builder.
  if (process.platform === 'darwin' && app.dock) {
    const dockIcon = nativeImage.createFromPath(ICON_PATH);
    if (!dockIcon.isEmpty()) app.dock.setIcon(dockIcon);
  }
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
