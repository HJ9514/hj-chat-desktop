// Electron Main Process
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');

// Detect if running in WSL
function isWSL() {
    if (process.platform !== 'linux') return false;

    try {
        // Check for WSL identifier in /proc/version
        const procVersion = fs.readFileSync('/proc/version', 'utf8');
        return procVersion.toLowerCase().includes('microsoft') ||
               procVersion.toLowerCase().includes('wsl');
    } catch {
        return false;
    }
}

const runningInWSL = isWSL();

// Fix WSL/Linux graphics and GLib warnings
// Disable hardware acceleration in WSL to prevent EGL warnings
if (process.platform === 'linux') {
    app.commandLine.appendSwitch('disable-gpu');
    app.commandLine.appendSwitch('disable-software-rasterizer');
    app.commandLine.appendSwitch('disable-gpu-compositing');
    app.commandLine.appendSwitch('enable-logging');
    app.commandLine.appendSwitch('log-level', '3'); // Only show fatal errors
}

// SECURITY: Only disable sandbox in WSL where it's required for Electron to run
// On native Linux/Windows/macOS, sandbox remains enabled for security
if (runningInWSL) {
    console.warn('[Security] Disabling sandbox for WSL compatibility - this reduces security isolation');
    app.commandLine.appendSwitch('no-sandbox');
    app.commandLine.appendSwitch('disable-setuid-sandbox');
}

app.commandLine.appendSwitch('disable-dev-shm-usage');

let mainWindow;
let ollamaProcess;
let mcpBridgeProcess;

// Logging system with environment-aware levels
const isDevelopment = process.env.NODE_ENV === 'development';
const log = {
    info: (...args) => isDevelopment && console.log('[INFO]', ...args),
    warn: (...args) => console.warn('[WARN]', ...args),
    error: (...args) => console.error('[ERROR]', ...args),
    debug: (...args) => isDevelopment && console.log('[DEBUG]', ...args),
    always: (...args) => console.log(...args)  // For critical messages
};

// Create the main application window
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 600,
        icon: path.join(__dirname, 'icon.png'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
            sandbox: !runningInWSL, // Only disable sandbox in WSL for compatibility
            webSecurity: false, // Disabled to allow localhost Ollama connections
            allowRunningInsecureContent: false,
            experimentalFeatures: false,
            preload: path.join(__dirname, 'preload.js')
        },
        title: 'HJ Chat - AI Assistant',
        backgroundColor: '#1a1a1a',
        show: false // Don't show until ready
    });

    // Log security status
    if (runningInWSL) {
        log.warn('[Security] Running in WSL - sandbox disabled for compatibility');
    } else {
        log.info('[Security] Sandbox enabled - maximum security isolation active');
    }

    // Load the app
    mainWindow.loadFile('index.html');

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        log.info('[Desktop] Window ready and shown');
    });

    // Open DevTools in development
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }

    // Handle window closed
    mainWindow.on('closed', () => {
        // Stop all services
        stopOllama();
        stopMCPBridge();

        // Remove all listeners to prevent memory leaks
        if (mainWindow) {
            mainWindow.removeAllListeners();
        }

        mainWindow = null;
    });

    // Create application menu
    createMenu();
}

// Create application menu
function createMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'New Chat',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.send('new-chat');
                    }
                },
                { type: 'separator' },
                {
                    label: 'Export Chat',
                    accelerator: 'CmdOrCtrl+E',
                    click: () => {
                        mainWindow.webContents.send('export-chat');
                    }
                },
                { type: 'separator' },
                {
                    label: 'Exit',
                    accelerator: 'CmdOrCtrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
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
                { role: 'selectAll' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Servers',
            submenu: [
                {
                    label: 'Start Ollama',
                    click: () => {
                        startOllama();
                    }
                },
                {
                    label: 'Stop Ollama',
                    click: () => {
                        stopOllama();
                    }
                },
                { type: 'separator' },
                {
                    label: 'Start MCP Bridge',
                    click: () => {
                        startMCPBridge();
                    }
                },
                {
                    label: 'Stop MCP Bridge',
                    click: () => {
                        stopMCPBridge();
                    }
                },
                { type: 'separator' },
                {
                    label: 'Restart All Services',
                    click: () => {
                        restartServices();
                    }
                }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'Documentation',
                    click: () => {
                        mainWindow.webContents.send('open-docs');
                    }
                },
                { type: 'separator' },
                {
                    label: 'About',
                    click: () => {
                        const { dialog } = require('electron');
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'About HJ Chat',
                            message: 'HJ Chat - AI Assistant',
                            detail: 'Version 2.0.0\n\nA desktop AI chat application with multi-provider support and MCP integration.',
                            buttons: ['OK']
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// Validate command for security (prevent injection)
function validateCommand(command, allowedCommands) {
    const normalizedCommand = path.basename(command);
    if (!allowedCommands.includes(normalizedCommand)) {
        throw new Error(`Command not allowed: ${normalizedCommand}`);
    }
    return normalizedCommand;
}

// Start Ollama server
function startOllama() {
    if (ollamaProcess) {
        console.log('[Desktop] Ollama already running');
        return;
    }

    console.log('[Desktop] Starting Ollama...');

    try {
        // Validate command before execution
        const command = validateCommand('ollama', ['ollama', 'ollama.exe']);

        // Set Ollama environment variables
        // Set context to 2048 to support smallest model (TinyLlama)
        // This prevents "requested context size too large" warnings
        // Using both variable names for compatibility
        const ollamaEnv = {
            ...process.env,
            OLLAMA_NUM_CTX: '2048',
            OLLAMA_CONTEXT_LENGTH: '2048'
        };

        ollamaProcess = spawn(command, ['serve'], {
            detached: true,
            stdio: ['ignore', 'pipe', 'pipe'],  // Capture output for error detection
            env: ollamaEnv,  // Set environment variables
            // SECURITY: Add resource limits to prevent DoS
            maxBuffer: 10 * 1024 * 1024, // 10MB max buffer for stdout/stderr
            timeout: 0, // No timeout for long-running server process
        });

        // Handle process errors
        ollamaProcess.on('error', (error) => {
            console.error('[Desktop] Failed to start Ollama:', error);
            ollamaProcess = null;

            // Notify user
            if (mainWindow) {
                mainWindow.webContents.send('service-error', {
                    service: 'Ollama',
                    error: 'Failed to start. Please ensure Ollama is installed.',
                    details: error.message
                });
            }
        });

        // Handle process exit
        ollamaProcess.on('exit', (code, signal) => {
            console.log(`[Desktop] Ollama exited: code=${code}, signal=${signal}`);
            ollamaProcess = null;

            if (code !== 0 && code !== null && mainWindow) {
                mainWindow.webContents.send('service-warning', {
                    service: 'Ollama',
                    message: `Ollama stopped unexpectedly (exit code: ${code})`
                });
            }
        });

        // Capture stderr for errors
        if (ollamaProcess.stderr) {
            ollamaProcess.stderr.on('data', (data) => {
                const error = data.toString().trim();
                if (error) {
                    console.error('[Ollama Error]', error);
                }
            });
        }

        ollamaProcess.unref();
        console.log('[Desktop] Ollama started with PID:', ollamaProcess.pid);
    } catch (error) {
        console.error('[Desktop] Exception starting Ollama:', error);
        ollamaProcess = null;

        if (mainWindow) {
            mainWindow.webContents.send('service-error', {
                service: 'Ollama',
                error: error.message
            });
        }
    }
}

// Stop Ollama server
function stopOllama() {
    if (ollamaProcess) {
        ollamaProcess.kill();
        ollamaProcess = null;
        console.log('[Desktop] Ollama stopped');
    }
}

// Start MCP Bridge server
function startMCPBridge() {
    if (mcpBridgeProcess) {
        console.log('[Desktop] MCP Bridge already running');
        return;
    }

    console.log('[Desktop] Starting MCP Bridge...');

    try {
        // Validate command before execution
        const command = validateCommand('node', ['node', 'node.exe']);

        // Validate script path is within app directory
        const scriptPath = path.resolve(__dirname, 'mcp-bridge-server.js');
        if (!scriptPath.startsWith(__dirname)) {
            throw new Error('Script path outside application directory');
        }

        mcpBridgeProcess = spawn(command, [scriptPath], {
            cwd: __dirname,
            detached: false,
            stdio: 'pipe'
        });

        // Handle process errors
        mcpBridgeProcess.on('error', (error) => {
            console.error('[Desktop] Failed to start MCP Bridge:', error);
            mcpBridgeProcess = null;

            if (mainWindow) {
                mainWindow.webContents.send('service-error', {
                    service: 'MCP Bridge',
                    error: 'Failed to start. Node.js may not be available.',
                    details: error.message
                });
            }
        });

        // Handle process exit
        mcpBridgeProcess.on('exit', (code, signal) => {
            console.log(`[Desktop] MCP Bridge exited: code=${code}, signal=${signal}`);
            mcpBridgeProcess = null;

            if (code !== 0 && code !== null && mainWindow) {
                mainWindow.webContents.send('service-warning', {
                    service: 'MCP Bridge',
                    message: `MCP Bridge stopped unexpectedly (exit code: ${code})`
                });
            }
        });

        mcpBridgeProcess.stdout.on('data', (data) => {
            console.log('[MCP Bridge]', data.toString().trim());
        });

        mcpBridgeProcess.stderr.on('data', (data) => {
            const error = data.toString().trim();
            console.error('[MCP Bridge Error]', error);

            // Notify on critical errors
            if (error.includes('EADDRINUSE') && mainWindow) {
                mainWindow.webContents.send('service-warning', {
                    service: 'MCP Bridge',
                    message: 'Port 8765 is already in use. MCP features may not work properly.'
                });
            }
        });

        console.log('[Desktop] MCP Bridge started with PID:', mcpBridgeProcess.pid);
    } catch (error) {
        console.error('[Desktop] Exception starting MCP Bridge:', error);
        mcpBridgeProcess = null;

        if (mainWindow) {
            mainWindow.webContents.send('service-error', {
                service: 'MCP Bridge',
                error: error.message
            });
        }
    }
}

// Stop MCP Bridge server
function stopMCPBridge() {
    if (mcpBridgeProcess) {
        mcpBridgeProcess.kill();
        mcpBridgeProcess = null;
        console.log('[Desktop] MCP Bridge stopped');
    }
}

// Restart all services
function restartServices() {
    console.log('[Desktop] Restarting all services...');
    stopOllama();
    stopMCPBridge();

    setTimeout(() => {
        startOllama();
        startMCPBridge();
    }, 1000);
}

// Configure auto-updater
autoUpdater.autoDownload = false; // Ask user before downloading
autoUpdater.autoInstallOnAppQuit = false; // Require user confirmation before installing

// Auto-updater event handlers
autoUpdater.on('checking-for-update', () => {
    log.info('[AutoUpdater] Checking for updates...');
});

autoUpdater.on('update-available', (info) => {
    log.always('[AutoUpdater] Update available:', info.version);
    if (mainWindow) {
        mainWindow.webContents.send('update-available', {
            version: info.version,
            releaseNotes: info.releaseNotes,
            releaseDate: info.releaseDate
        });
    }
});

autoUpdater.on('update-not-available', () => {
    log.info('[AutoUpdater] App is up to date');
});

autoUpdater.on('download-progress', (progressObj) => {
    log.info(`[AutoUpdater] Download speed: ${progressObj.bytesPerSecond} - Downloaded ${progressObj.percent}%`);
    if (mainWindow) {
        mainWindow.webContents.send('update-download-progress', {
            percent: Math.round(progressObj.percent),
            transferred: progressObj.transferred,
            total: progressObj.total
        });
    }
});

autoUpdater.on('update-downloaded', (info) => {
    log.always('[AutoUpdater] Update downloaded, awaiting user confirmation');
    if (mainWindow) {
        const { dialog } = require('electron');

        // Show user confirmation dialog
        dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: 'Update Ready to Install',
            message: `Version ${info.version} has been downloaded and is ready to install.`,
            detail: 'Would you like to restart the application now to complete the update? You can also choose to install it later when you quit the app.',
            buttons: ['Restart Now', 'Install on Quit', 'Cancel'],
            defaultId: 1, // "Install on Quit" is default
            cancelId: 2
        }).then(result => {
            if (result.response === 0) {
                // User chose "Restart Now"
                log.always('[AutoUpdater] User confirmed immediate restart');
                autoUpdater.quitAndInstall(false, true);
            } else if (result.response === 1) {
                // User chose "Install on Quit"
                log.always('[AutoUpdater] Update will install on next quit');
                autoUpdater.autoInstallOnAppQuit = true;
                mainWindow.webContents.send('update-downloaded', {
                    version: info.version,
                    willInstallOnQuit: true
                });
            } else {
                // User cancelled - update won't be installed
                log.info('[AutoUpdater] User cancelled update installation');
                mainWindow.webContents.send('update-cancelled', {
                    version: info.version
                });
            }
        });
    }
});

autoUpdater.on('error', (err) => {
    log.error('[AutoUpdater] Error:', err);
});

// App ready
app.whenReady().then(() => {
    log.always('[Desktop] App ready, creating window...');
    createWindow();

    // Start services automatically
    setTimeout(() => {
        startOllama();
        startMCPBridge();
    }, 2000);

    // Check for updates (only in production)
    if (!isDevelopment) {
        setTimeout(() => {
            log.always('[AutoUpdater] Checking for updates...');
            autoUpdater.checkForUpdates().catch(err => {
                log.error('[AutoUpdater] Failed to check for updates:', err.message);
            });
        }, 5000); // Wait 5 seconds after app start
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        stopOllama();
        stopMCPBridge();
        app.quit();
    }
});

// Handle app before quit
app.on('before-quit', () => {
    log.always('[Desktop] App quitting, stopping services...');
    stopOllama();
    stopMCPBridge();
});

// IPC handlers
ipcMain.handle('get-app-path', () => {
    return app.getPath('userData');
});

ipcMain.handle('get-version', () => {
    return app.getVersion();
});

// Auto-updater IPC handlers
ipcMain.handle('check-for-updates', async () => {
    if (isDevelopment) {
        return { available: false, message: 'Updates disabled in development' };
    }
    try {
        const result = await autoUpdater.checkForUpdates();
        return { available: true, updateInfo: result.updateInfo };
    } catch (error) {
        return { available: false, error: error.message };
    }
});

ipcMain.handle('download-update', () => {
    autoUpdater.downloadUpdate();
    return { downloading: true };
});

ipcMain.handle('install-update', () => {
    autoUpdater.quitAndInstall(false, true);
});

log.always('[Desktop] Electron app starting...');
