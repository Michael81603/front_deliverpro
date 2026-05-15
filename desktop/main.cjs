const path = require('node:path');
const { app, BrowserWindow, ipcMain, shell, screen } = require('electron');

const DEFAULT_API_ORIGIN = 'http://127.0.0.1:8000';
const API_ORIGIN = (process.env.DELIVERPRO_API_ORIGIN || process.env.VITE_API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/+$/, '');
const API_HOSTNAME = new URL(API_ORIGIN).hostname;

function resolveAppEntry() {
  if (process.env.ELECTRON_START_URL) {
    return { url: process.env.ELECTRON_START_URL };
  }
  return { file: path.join(__dirname, '..', 'dist', 'index.html') };
}

function getInitialWindowBounds() {
  const { width: workWidth, height: workHeight } = screen.getPrimaryDisplay().workAreaSize;
  const margin = 56;
  const width = Math.max(900, Math.min(1280, workWidth - margin));
  const height = Math.max(620, Math.min(820, workHeight - margin));

  return {
    width,
    height,
    minWidth: Math.min(900, width),
    minHeight: Math.min(600, height),
  };
}

function createWindow() {
  const bounds = getInitialWindowBounds();
  const win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    minWidth: bounds.minWidth,
    minHeight: bounds.minHeight,
    backgroundColor: '#0a0c10',
    title: 'DeliverPro Finance',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  const entry = resolveAppEntry();
  if (entry.url) {
    win.loadURL(entry.url);
  } else {
    win.loadFile(entry.file);
  }
}

function safeApiUrl(inputUrl) {
  const parsedInput = new URL(inputUrl, API_ORIGIN);
  const allowedProtocol = parsedInput.protocol === 'https:' || parsedInput.protocol === 'http:';
  if (!allowedProtocol) {
    throw new Error('Protocole API non autorise.');
  }

  let parsed = parsedInput;
  const sameHost = parsed.hostname === API_HOSTNAME;
  if (!sameHost && parsed.pathname.startsWith('/api/')) {
    parsed = new URL(`${parsed.pathname}${parsed.search}`, API_ORIGIN);
  }

  const finalAllowedProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
  if (!finalAllowedProtocol || parsed.hostname !== API_HOSTNAME) {
    throw new Error('Origin API non autorisee.');
  }
  return parsed.toString();
}

ipcMain.handle('backend:request', async (_event, payload = {}) => {
  const method = payload.method || 'GET';
  const headers = payload.headers || {};
  const body = payload.body;
  const responseType = payload.responseType || 'json';
  let url;

  try {
    url = safeApiUrl(payload.url || '/');
  } catch (error) {
    const message = error?.message || 'URL API invalide';
    return {
      ok: false,
      status: 0,
      data: { detail: message },
      text: message,
    };
  }

  let response;
  try {
    response = await fetch(url, { method, headers, body });
  } catch (error) {
    const message = error?.message || 'Backend inaccessible';
    return {
      ok: false,
      status: 0,
      data: {
        detail: `API inaccessible sur ${API_ORIGIN}. Verifie que le backend Django est lance.`,
        error: message,
      },
      text: message,
    };
  }

  if (responseType === 'blob') {
    const bytes = Buffer.from(await response.arrayBuffer());
    return {
      ok: response.ok,
      status: response.status,
      data: bytes.toString('base64'),
      text: '',
      contentType: response.headers.get('content-type') || 'application/octet-stream',
      isBase64: true,
    };
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
    text,
  };
});

ipcMain.handle('desktop:config', () => ({
  apiOrigin: API_ORIGIN,
  isPackaged: app.isPackaged,
}));

app.whenReady().then(() => {
  console.log(`[desktop] API origin: ${API_ORIGIN}`);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
