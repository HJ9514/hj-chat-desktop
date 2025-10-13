// Cleanup Integration Module
// Ensures all modules with event listeners properly cleanup to prevent memory leaks

(function() {
    const cleanupIntegration = {
        name: 'core/cleanup-integration',
        modulesWithCleanup: [],

        init(app) {
            console.log('[Cleanup-Integration] Initializing cleanup integration');
            this.app = app;
            this.setupGlobalCleanup();
            this.registerModuleCleanups();
            return this;
        },

        setupGlobalCleanup() {
            // Main cleanup on page unload
            window.addEventListener('beforeunload', () => {
                console.log('[Cleanup-Integration] Page unloading - cleaning up all modules');
                this.cleanupAllModules();
            });

            // Cleanup on visibility change (mobile/tabs)
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    console.log('[Cleanup-Integration] Page hidden - saving state');
                    this.saveState();
                }
            });

            // Cleanup on errors
            window.addEventListener('error', (e) => {
                console.error('[Cleanup-Integration] Global error detected:', e);
                // Don't cleanup on errors, just log
            });

            // Periodic cleanup check (every 5 minutes)
            setInterval(() => {
                this.performHealthCheck();
            }, 300000);
        },

        registerModuleCleanups() {
            // List of modules that need cleanup
            const modulesNeedingCleanup = [
                'services/api',
                'ui/input',
                'ui/sidebar',
                'ui/messages',
                'ui/notifications',
                'features/chat',
                'features/theme',
                'features/mcp-enhanced',
                'features/gems',
                'enhancements/audio',
                'enhancements/autosave',
                'enhancements/keyboard',
                'enhancements/performance',
                'enhancements/loading',
                'core/events',
                'core/cleanup'
            ];

            // Register cleanup for each module
            modulesNeedingCleanup.forEach(moduleName => {
                const module = this.app.getModule(moduleName);
                if (module && typeof module.cleanup === 'function') {
                    this.modulesWithCleanup.push({
                        name: moduleName,
                        cleanup: () => module.cleanup()
                    });
                    console.log(`[Cleanup-Integration] Registered cleanup for ${moduleName}`);
                } else if (module) {
                    console.warn(`[Cleanup-Integration] Module ${moduleName} has no cleanup method`);
                }
            });

            console.log(`[Cleanup-Integration] Registered ${this.modulesWithCleanup.length} modules for cleanup`);
        },

        cleanupAllModules() {
            console.log('[Cleanup-Integration] Starting full cleanup...');

            // Save state first
            this.saveState();

            // Cleanup each registered module
            this.modulesWithCleanup.forEach(({ name, cleanup }) => {
                try {
                    console.log(`[Cleanup-Integration] Cleaning up ${name}`);
                    cleanup();
                } catch (error) {
                    console.error(`[Cleanup-Integration] Error cleaning up ${name}:`, error);
                }
            });

            // Clear all intervals and timeouts (brute force as last resort)
            this.clearAllTimers();

            console.log('[Cleanup-Integration] Cleanup complete');
        },

        saveState() {
            // Save current chat draft
            const autosave = this.app.getModule('enhancements/autosave');
            if (autosave && autosave.saveDraft) {
                autosave.saveDraft();
            }

            // Save theme preference
            const theme = this.app.getModule('features/theme');
            if (theme) {
                const storage = this.app.getModule('storage');
                if (storage) {
                    storage.set('theme_mode', theme.getThemeMode());
                }
            }

            // Save MCP configuration
            const mcp = this.app.getModule('features/mcp-enhanced');
            if (mcp && mcp.saveConfiguration) {
                mcp.saveConfiguration();
            }
        },

        performHealthCheck() {
            console.log('[Cleanup-Integration] Performing health check');

            // Check memory usage
            if (performance.memory) {
                const usedMemory = performance.memory.usedJSHeapSize;
                const totalMemory = performance.memory.jsHeapSizeLimit;
                const memoryPercent = (usedMemory / totalMemory) * 100;

                if (memoryPercent > 80) {
                    console.warn(`[Cleanup-Integration] High memory usage: ${memoryPercent.toFixed(2)}%`);
                    // Trigger partial cleanup
                    this.performPartialCleanup();
                }
            }

            // Check listener count
            const cleanup = this.app.getModule('cleanup');
            if (cleanup && cleanup.getStats) {
                const stats = cleanup.getStats();
                console.log('[Cleanup-Integration] Resource stats:', stats);

                // Warn if too many listeners
                if (stats.listeners > 100) {
                    console.warn(`[Cleanup-Integration] High listener count: ${stats.listeners}`);
                }
            }
        },

        performPartialCleanup() {
            console.log('[Cleanup-Integration] Performing partial cleanup');

            // Clear old messages
            const messages = this.app.getModule('ui/messages');
            if (messages && messages.clearOldMessages) {
                messages.clearOldMessages();
            }

            // Clear unused cache
            const domCache = this.app.getModule('core/dom-cache');
            if (domCache && domCache.clear) {
                domCache.clear();
            }

            // Garbage collection hint (if available)
            if (global.gc) {
                global.gc();
            }
        },

        clearAllTimers() {
            // Nuclear option - clear all timers
            // Use with caution as this affects all timers in the application
            const maxId = setTimeout(() => {}, 0);
            for (let i = 0; i < maxId; i++) {
                clearTimeout(i);
                clearInterval(i);
            }
        },

        // Manual cleanup trigger
        triggerCleanup() {
            console.log('[Cleanup-Integration] Manual cleanup triggered');
            this.cleanupAllModules();
        },

        getStatus() {
            return {
                modulesRegistered: this.modulesWithCleanup.length,
                modules: this.modulesWithCleanup.map(m => m.name),
                memoryUsage: performance.memory ? {
                    used: performance.memory.usedJSHeapSize,
                    total: performance.memory.jsHeapSizeLimit,
                    percent: ((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100).toFixed(2) + '%'
                } : 'Not available'
            };
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('core/cleanup-integration', cleanupIntegration);
    }

    // Expose cleanup trigger globally for debugging
    window.triggerCleanup = () => {
        const module = window.OllamaApp?.getModule?.('core/cleanup-integration');
        if (module) {
            module.triggerCleanup();
        }
    };
})();