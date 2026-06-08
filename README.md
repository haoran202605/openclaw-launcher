# OpenClaw Launcher

A beautiful desktop application for installing and managing OpenClaw on Windows. Built with Electron.

![OpenClaw Launcher](https://img.shields.io/badge/Electron-42.3.3-47848F?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Windows%20x64-blue?style=flat-square)

## Features

- **One-click Install** - Install or uninstall OpenClaw with a single click
- **Gateway Manager** - Start, stop, and restart the OpenClaw Gateway daemon
- **Config Editor** - View and edit all OpenClaw configuration files (TOML, YAML, JSON, .env)
- **API Keys Manager** - Safely store and manage API keys used by OpenClaw skills
- **Task Viewer** - Monitor and run scheduled tasks/cron jobs
- **Dark Theme** - Beautiful purple gradient UI designed for developers

## Screenshots

> _Screenshots coming soon_

## Download

**Latest Release:** [OpenClaw Launcher Setup 1.0.0.exe](https://github.com/haoran202605/openclaw-launcher/releases)

Or use the portable version directly from `dist\win-unpacked\OpenClaw Launcher.exe`.

## Requirements

- Windows 10/11 (x64)
- Node.js (optional, only needed if running from source)

## Install from Release

1. Download `OpenClaw Launcher Setup 1.0.0.exe` from the [Releases](https://github.com/haoran202605/openclaw-launcher/releases) page
2. Run the installer
3. Choose installation directory
4. Launch from Start Menu or Desktop shortcut

## Install from Source

```bash
git clone https://github.com/haoran202605/openclaw-launcher.git
cd openclaw-launcher
npm install
npm start        # Development mode
npm run build    # Build .exe installer
```

## Usage

### Install OpenClaw

1. Launch OpenClaw Launcher
2. Go to the **Install** tab
3. Click **Install OpenClaw** and wait for completion
4. Refresh to verify the installation

### Manage Gateway

1. Go to the **Gateway** tab
2. Click **Start** to launch the OpenClaw Gateway daemon
3. Use **Stop** / **Restart** to control it

### Configure API Keys

1. Go to the **API Keys** tab
2. Enter your key name (e.g. `NVIDIA_API_KEY`) and value
3. Click **Add Key** — keys are stored in `~/.openclaw/.env`

### Edit Config Files

1. Go to the **Config** tab
2. Select a config file from the dropdown
3. Edit and click **Save**

## Tech Stack

- [Electron](https://electronjs.org/) 42.3.3
- [electron-builder](https://www.electron.build/) for packaging
- Pure HTML/CSS/JS — no external UI frameworks

## License

MIT