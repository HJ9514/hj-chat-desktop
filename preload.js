// Electron Preload Script
// Provides secure bridge between renderer and main process

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
    // Get app information
    getAppPath: () => ipcRenderer.invoke('get-app-path'),
    getVersion: () => ipcRenderer.invoke('get-version'),

    // Listen to events from main process
    onNewChat: (callback) => {
        ipcRenderer.on('new-chat', callback);
    },
    onExportChat: (callback) => {
        ipcRenderer.on('export-chat', callback);
    },
    onOpenDocs: (callback) => {
        ipcRenderer.on('open-docs', callback);
    },

    // Desktop app detection
    isDesktop: true,
    platform: process.platform
});

console.log('[Preload] Preload script executed - Desktop mode enabled');
