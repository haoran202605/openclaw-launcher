const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 800, height: 650,
    minWidth: 700, minHeight: 550,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') },
    title: 'OpenClaw Launcher',
    backgroundColor: '#1a1a2e',
    autoHideMenuBar: true,
    show: false
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  win.once('ready-to-show', () => {
    win.show();
  });

  if (process.argv.includes('--dev')) {
    win.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// ─── Helpers ────────────────────────────────────────────────────────────────

function execPs(cmd) {
  return new Promise((resolve, reject) => {
    exec(`powershell -NoProfile -Command "${cmd}"`, { shell: false }, (err, stdout, stderr) => {
      if (err) reject(new Error(stderr || err.message));
      else resolve(stdout.trim());
    });
  });
}

function execCmd(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { shell: true }, (err, stdout, stderr) => {
      resolve({ success: !err, output: (stdout || '').trim(), error: (stderr || '').trim() });
    });
  });
}

// ─── IPC: System ────────────────────────────────────────────────────────────

ipcMain.handle('get-system-info', async () => {
  try {
    // Use where.exe to find node/npm reliably
    const nodePath = await execPs("(where.exe node)[0]").catch(() => 'not found');
    const npmPath = await execPs("(where.exe npm)[0]").catch(() => 'not found');
    const node = process.version;
    const npmOut = await execPs('(npm --version) 2>$null');
    const npm = npmOut || 'N/A';

    // Check openclaw
    let openclawVer = null;
    let installed = false;
    try {
      const ocOut = await execPs('(npm list -g openclaw --depth=0 --json 2>$null | ConvertFrom-Json).dependencies.openclaw.version');
      if (ocOut) { openclawVer = ocOut; installed = true; }
    } catch {}

    // If above failed, try text parse
    if (!installed) {
      const ocRaw = await execPs('(npm list -g openclaw --depth=0 2>$null)');
      if (ocRaw && ocRaw.includes('openclaw')) {
        const m = ocRaw.match(/openclaw@(\S+)/);
        if (m) { openclawVer = m[1]; installed = true; }
      }
    }

    const platform = os.platform();
    const arch = os.arch();
    const cpus = os.cpus().length;
    const mem = Math.round(os.totalmem() / 1024 / 1024 / 1024) + ' GB';
    const home = os.homedir();
    const openclawPath = path.join(home, '.openclaw');
    const configExists = fs.existsSync(path.join(openclawPath, 'config.toml')) ||
                          fs.existsSync(path.join(openclawPath, 'config.yml')) ||
                          fs.existsSync(path.join(openclawPath, 'config.json')) ||
                          fs.existsSync(path.join(openclawPath, '.env'));

    return { node, npm, openclawVer, installed, arch, platform, cpus, mem, home, openclawPath, configExists, nodePath, npmPath };
  } catch (e) {
    return { node: process.version, npm: 'N/A', openclawVer: null, installed: false, arch: os.arch(), platform: os.platform(), cpus: os.cpus().length, mem: Math.round(os.totalmem() / 1024 / 1024 / 1024) + ' GB', home: os.homedir(), openclawPath: path.join(os.homedir(), '.openclaw'), configExists: false, nodePath: 'error', npmPath: 'error', _error: e.message };
  }
});

ipcMain.handle('install-openclaw', async () => {
  win.webContents.send('install-progress', 'Installing OpenClaw via npm...');
  try {
    const r = await execCmd('npm install -g openclaw');
    win.webContents.send('install-progress', r.success ? 'Installation complete!' : 'Install failed: ' + r.error);
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    win.webContents.send('install-progress', 'Install error: ' + e.message);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('uninstall-openclaw', async () => {
  try {
    const r = await execCmd('npm uninstall -g openclaw');
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('run-openclaw-cmd', async (_, args) => {
  const cmd = `npx openclaw ${args.join(' ')}`;
  try {
    const r = await execCmd(cmd);
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ─── IPC: Gateway ────────────────────────────────────────────────────────────

ipcMain.handle('gateway-status', async () => {
  try {
    const r = await execCmd('openclaw gateway status');
    const running = r.success && (r.output.includes('running') || r.output.includes('online') || r.output.includes('started') || r.output.includes('pid'));
    return { running, output: r.output || r.error };
  } catch (e) {
    return { running: false, output: e.message };
  }
});

ipcMain.handle('gateway-start', async () => {
  try {
    const r = await execCmd('openclaw gateway start');
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('gateway-stop', async () => {
  try {
    const r = await execCmd('openclaw gateway stop');
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('gateway-restart', async () => {
  try {
    const r = await execCmd('openclaw gateway restart');
    return { success: r.success, output: r.output, error: r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ─── IPC: Config Files ──────────────────────────────────────────────────────

ipcMain.handle('read-config', async () => {
  const configPaths = [
    path.join(os.homedir(), '.openclaw', 'config.toml'),
    path.join(os.homedir(), '.openclaw', 'config.yml'),
    path.join(os.homedir(), '.openclaw', 'config.json'),
    path.join(os.homedir(), '.openclaw', '.env'),
  ];
  for (const p of configPaths) {
    if (fs.existsSync(p)) {
      const content = fs.readFileSync(p, 'utf8');
      return { path: p, content };
    }
  }
  return { path: null, content: '' };
});

ipcMain.handle('save-config', async (_, { filePath, content }) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-config-dir', () => path.join(os.homedir(), '.openclaw'));

ipcMain.handle('list-config-files', async () => {
  const dir = path.join(os.homedir(), '.openclaw');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => {
    const ext = path.extname(f).toLowerCase();
    return ['.toml', '.yml', '.yaml', '.json', '.env'].includes(ext);
  }).map(f => ({ name: f, path: path.join(dir, f) }));
});

ipcMain.handle('read-file', async (_, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return { success: true, content };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('write-file', async (_, { filePath, content }) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ─── IPC: API Keys ──────────────────────────────────────────────────────────

ipcMain.handle('get-api-keys', async () => {
  const envPath = path.join(os.homedir(), '.openclaw', '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const keys = {};
  content.split('\n').forEach(line => {
    line = line.trim();
    if (!line || line.startsWith('#')) return;
    const idx = line.indexOf('=');
    if (idx > 0) keys[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  });
  return keys;
});

ipcMain.handle('set-api-key', async (_, { name, value }) => {
  const envPath = path.join(os.homedir(), '.openclaw', '.env');
  const dir = path.dirname(envPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  let content = '';
  if (fs.existsSync(envPath)) content = fs.readFileSync(envPath, 'utf8');

  const lines = content.split('\n');
  let found = false;
  const newLines = lines.map(line => {
    if (line.trim().startsWith(name + '=')) { found = true; return name + '=' + value; }
    return line;
  });
  if (!found) newLines.push(name + '=' + value);

  fs.writeFileSync(envPath, newLines.join('\n'), 'utf8');
  return { success: true };
});

ipcMain.handle('remove-api-key', async (_, name) => {
  const envPath = path.join(os.homedir(), '.openclaw', '.env');
  if (!fs.existsSync(envPath)) return { success: true };
  let content = fs.readFileSync(envPath, 'utf8');
  content = content.split('\n').filter(line => !line.trim().startsWith(name + '=')).join('\n');
  fs.writeFileSync(envPath, content, 'utf8');
  return { success: true };
});

// ─── IPC: Tasks / Cron ──────────────────────────────────────────────────────

ipcMain.handle('get-tasks', async () => {
  try {
    const r = await execCmd('openclaw tasks list');
    return { success: r.success, output: r.output || r.error };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('run-task', async (_, taskId) => {
  try {
    const r = await execCmd(`openclaw tasks run "${taskId}"`);
    return { success: r.success, output: r.output };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ─── IPC: Open Folder ───────────────────────────────────────────────────────

ipcMain.handle('open-folder', (_, folderPath) => {
  shell.openPath(folderPath);
});

ipcMain.handle('open-url', (_, url) => {
  shell.openExternal(url);
});