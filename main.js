const path = require('path');
const { app, BrowserWindow, ipcMain } = require('electron');

const API_ORIGIN = 'https://gestion-complet.onrender.com';
const API_HOSTNAME = new URL(API_ORIGIN).hostname;

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 1080,
    minHeight: 760,
    backgroundColor: '#0a0c10',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.loadFile(path.join(__dirname, 'DeliveryManager.html'));
}

function safeUrl(inputUrl) {
  const parsedInput = new URL(inputUrl, API_ORIGIN);
  const allowedProtocol = parsedInput.protocol === 'https:' || parsedInput.protocol === 'http:';

  if (!allowedProtocol) {
    throw new Error('Origin API non autorisee');
  }

  let parsed = parsedInput;
  const sameHost = parsed.hostname === API_HOSTNAME;
  if (!sameHost && parsed.pathname.startsWith('/api/')) {
    parsed = new URL(`${parsed.pathname}${parsed.search}`, API_ORIGIN);
  }

  const finalSameHost = parsed.hostname === API_HOSTNAME;
  const finalAllowedProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';

  if (!finalSameHost || !finalAllowedProtocol) {
    throw new Error('Origin API non autorisee');
  }
  return parsed.toString();
}

ipcMain.handle('backend:request', async (_event, payload) => {
  const url = safeUrl(payload.url);
  const method = payload.method || 'GET';
  const headers = payload.headers || {};
  const body = payload.body;

  const response = await fetch(url, { method, headers, body });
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

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
