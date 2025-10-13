// Error Recovery Enhancements Module
// Extends error-boundary with advanced recovery features

(function() {
    const errorRecoveryEnhancements = {
        name: 'error-recovery-enhancements',
        retryQueue: new Map(),
        maxRetries: 3,
        retryDelays: [1000, 3000, 5000], // Progressive delays
        errorLog: [],
        customErrorPages: new Map(),

        init(app) {
            console.log('[ErrorRecovery] Initializing error recovery enhancements');
            this.app = app;

            // Delay initialization to ensure error-boundary is ready
            setTimeout(() => {
                this.errorBoundary = app.getModule('error-boundary');

                if (this.errorBoundary) {
                    this.extendErrorBoundary();
                } else {
                    console.warn('[ErrorRecovery] Error boundary not found, retrying...');
                    setTimeout(() => this.init(app), 500);
                    return;
                }

                this.setupErrorLogging();
                this.setupCustomErrorPages();
            }, 100);

            return this;
        },

        extendErrorBoundary() {
            // Enhance the existing error boundary with advanced recovery
            const originalScheduleRetry = this.errorBoundary.scheduleRetry;

            // Enhanced retry mechanism with exponential backoff
            this.errorBoundary.scheduleRetry = (errorInfo) => {
                this.advancedRetry(errorInfo);
            };

            // Enhanced logging with persistence
            const originalLogError = this.errorBoundary.logError;
            this.errorBoundary.logError = (errorInfo) => {
                originalLogError.call(this.errorBoundary, errorInfo);
                this.persistErrorLog(errorInfo);
            };

            // Register custom handlers
            this.registerRecoveryHandlers();
        },

        // ===========================
        // ADVANCED RETRY MECHANISM
        // ===========================
        advancedRetry(errorInfo) {
            const retryKey = this.getRetryKey(errorInfo);
            let retryState = this.retryQueue.get(retryKey) || {
                attempts: 0,
                firstAttempt: Date.now(),
                lastAttempt: null
            };

            if (retryState.attempts >= this.maxRetries) {
                console.warn('[ErrorRecovery] Max retries reached for:', errorInfo.message);
                this.handleMaxRetriesExceeded(errorInfo);
                return;
            }

            const delay = this.retryDelays[retryState.attempts] || 5000;
            retryState.attempts++;
            retryState.lastAttempt = Date.now();
            this.retryQueue.set(retryKey, retryState);

            console.log(`[ErrorRecovery] Scheduling retry ${retryState.attempts}/${this.maxRetries} in ${delay}ms`);

            setTimeout(() => {
                this.executeRetry(errorInfo, retryState);
            }, delay);
        },

        executeRetry(errorInfo, retryState) {
            console.log(`[ErrorRecovery] Executing retry attempt ${retryState.attempts}`);

            // Emit retry event for modules to handle
            this.app.events.emit('error-retry', {
                error: errorInfo,
                attempt: retryState.attempts,
                maxAttempts: this.maxRetries
            });

            // Type-specific retry logic
            switch (errorInfo.type) {
                case 'network':
                case 'api':
                    this.retryNetworkRequest(errorInfo, retryState);
                    break;

                case 'module-init':
                    this.retryModuleLoad(errorInfo, retryState);
                    break;

                default:
                    this.genericRetry(errorInfo, retryState);
            }
        },

        retryNetworkRequest(errorInfo, retryState) {
            // Check network status first
            if (!navigator.onLine) {
                console.log('[ErrorRecovery] Network offline, waiting for connection...');
                this.waitForNetwork(() => {
                    this.executeRetry(errorInfo, retryState);
                });
                return;
            }

            // Attempt the network request again
            const api = this.app.getModule('services/api');
            if (api && errorInfo.context && errorInfo.context.request) {
                api.retry(errorInfo.context.request)
                    .then(() => {
                        console.log('[ErrorRecovery] Retry successful');
                        this.retryQueue.delete(this.getRetryKey(errorInfo));
                        this.notifyRecoverySuccess(errorInfo);
                    })
                    .catch((error) => {
                        console.error('[ErrorRecovery] Retry failed:', error);
                        if (retryState.attempts < this.maxRetries) {
                            this.advancedRetry(errorInfo);
                        }
                    });
            }
        },

        retryModuleLoad(errorInfo, retryState) {
            const moduleName = errorInfo.module;
            console.log(`[ErrorRecovery] Attempting to reload module: ${moduleName}`);

            // Try to dynamically reload the module
            const script = document.createElement('script');
            script.src = `${moduleName}.js?retry=${retryState.attempts}`;
            script.onload = () => {
                console.log(`[ErrorRecovery] Module ${moduleName} reloaded successfully`);
                this.retryQueue.delete(this.getRetryKey(errorInfo));
                this.notifyRecoverySuccess(errorInfo);
            };
            script.onerror = () => {
                console.error(`[ErrorRecovery] Failed to reload module ${moduleName}`);
                if (retryState.attempts < this.maxRetries) {
                    this.advancedRetry(errorInfo);
                }
            };
            document.head.appendChild(script);
        },

        genericRetry(errorInfo, retryState) {
            // Generic retry logic
            console.log('[ErrorRecovery] Attempting generic recovery');

            // Try to restore app state
            this.restoreAppState();

            // Clear any corrupted data
            this.clearCorruptedData();

            // Notify completion
            this.retryQueue.delete(this.getRetryKey(errorInfo));
        },

        waitForNetwork(callback) {
            const checkNetwork = () => {
                if (navigator.onLine) {
                    callback();
                } else {
                    setTimeout(checkNetwork, 1000);
                }
            };

            window.addEventListener('online', callback, { once: true });
            checkNetwork();
        },

        handleMaxRetriesExceeded(errorInfo) {
            console.error('[ErrorRecovery] All retry attempts failed for:', errorInfo);

            // Log permanently
            this.logPermanentFailure(errorInfo);

            // Show custom error page if available
            this.showCustomErrorPage(errorInfo);

            // Notify user
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showError(
                    'Unable to recover from error. Please refresh the page or contact support.',
                    10000
                );
            }
        },

        // ===========================
        // ENHANCED LOGGING
        // ===========================
        setupErrorLogging() {
            // Load existing error log from storage
            const storage = this.app.getModule('storage');
            if (storage) {
                this.errorLog = storage.get('error_log') || [];
            }

            // Set up periodic log export
            setInterval(() => {
                this.exportErrorLog();
            }, 60000); // Export every minute
        },

        persistErrorLog(errorInfo) {
            // Add to in-memory log
            this.errorLog.push({
                ...errorInfo,
                id: this.generateErrorId(),
                browserInfo: this.getBrowserInfo(),
                memoryInfo: this.getMemoryInfo()
            });

            // Limit log size
            if (this.errorLog.length > 1000) {
                this.errorLog = this.errorLog.slice(-500); // Keep last 500
            }

            // Save to storage
            const storage = this.app.getModule('storage');
            if (storage) {
                storage.set('error_log', this.errorLog);
            }

            // Also save to IndexedDB for larger storage
            this.saveToIndexedDB(errorInfo);
        },

        saveToIndexedDB(errorInfo) {
            if (!window.indexedDB) return;

            const request = indexedDB.open('ErrorLogs', 1);

            request.onsuccess = (event) => {
                const db = event.target.result;
                const transaction = db.transaction(['errors'], 'readwrite');
                const store = transaction.objectStore('errors');

                store.add({
                    ...errorInfo,
                    id: this.generateErrorId(),
                    timestamp: Date.now()
                });
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains('errors')) {
                    const store = db.createObjectStore('errors', { keyPath: 'id' });
                    store.createIndex('timestamp', 'timestamp');
                    store.createIndex('severity', 'severity');
                    store.createIndex('type', 'type');
                }
            };
        },

        exportErrorLog() {
            if (this.errorLog.length === 0) return;

            // Create a summary
            const summary = {
                totalErrors: this.errorLog.length,
                bySeverity: this.groupBy(this.errorLog, 'severity'),
                byType: this.groupBy(this.errorLog, 'type'),
                recentErrors: this.errorLog.slice(-10)
            };

            // Log to console for debugging
            console.log('[ErrorRecovery] Error Log Summary:', summary);

            // Send to monitoring service if configured
            if (this.app.config && this.app.config.get('monitoring.enabled')) {
                this.sendToMonitoring(summary);
            }
        },

        // ===========================
        // GRACEFUL DEGRADATION
        // ===========================
        setupGracefulDegradation() {
            // Define fallback functionality for critical features
            this.fallbackFunctions = new Map([
                ['api', this.provideOfflineMode],
                ['chat', this.provideLimitedChat],
                ['storage', this.provideMemoryStorage],
                ['theme', this.provideDefaultTheme]
            ]);
        },

        provideOfflineMode() {
            console.log('[ErrorRecovery] Switching to offline mode');

            // Enable offline indicators
            const statusBar = document.getElementById('statusBar');
            if (statusBar) {
                statusBar.classList.add('offline-mode');
                const indicator = statusBar.querySelector('#statusIndicator');
                if (indicator) {
                    indicator.textContent = '⚠️ Offline Mode';
                }
            }

            // Use cached data
            const cache = this.app.getModule('cache');
            if (cache) {
                cache.enableOfflineMode();
            }

            // Notify user
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showWarning('Working in offline mode. Some features may be limited.');
            }
        },

        provideLimitedChat() {
            console.log('[ErrorRecovery] Providing limited chat functionality');

            // Switch to demo mode
            const modelSelect = document.getElementById('modelSelect');
            if (modelSelect) {
                modelSelect.value = 'demo';
                modelSelect.disabled = true;
            }

            // Notify user
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('Chat is running in demo mode due to connection issues.');
            }
        },

        provideMemoryStorage() {
            console.log('[ErrorRecovery] Using in-memory storage as fallback');

            // Create in-memory storage
            window.tempStorage = new Map();

            // Override storage module
            const storage = this.app.getModule('storage');
            if (storage) {
                storage.get = (key) => window.tempStorage.get(key);
                storage.set = (key, value) => window.tempStorage.set(key, value);
            }
        },

        // ===========================
        // CUSTOM ERROR PAGES
        // ===========================
        setupCustomErrorPages() {
            // Define custom error pages for different scenarios
            this.customErrorPages.set('network', this.createNetworkErrorPage());
            this.customErrorPages.set('critical', this.createCriticalErrorPage());
            this.customErrorPages.set('maintenance', this.createMaintenancePage());
        },

        createNetworkErrorPage() {
            return {
                title: 'Connection Problem',
                message: 'Unable to connect to the server',
                icon: '🌐',
                actions: [
                    { label: 'Retry', action: () => location.reload() },
                    { label: 'Work Offline', action: () => this.provideOfflineMode() }
                ]
            };
        },

        createCriticalErrorPage() {
            return {
                title: 'Something went wrong',
                message: 'The application encountered an unexpected error',
                icon: '⚠️',
                actions: [
                    { label: 'Reload', action: () => location.reload() },
                    { label: 'Clear Data & Reload', action: () => this.clearAndReload() }
                ]
            };
        },

        createMaintenancePage() {
            return {
                title: 'Maintenance Mode',
                message: 'The application is currently being updated',
                icon: '🔧',
                actions: [
                    { label: 'Check Status', action: () => this.checkMaintenanceStatus() }
                ]
            };
        },

        showCustomErrorPage(errorInfo) {
            const pageConfig = this.customErrorPages.get(errorInfo.type) ||
                              this.customErrorPages.get('critical');

            if (!pageConfig) return;

            // Create overlay
            const overlay = document.createElement('div');
            overlay.className = 'error-page-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.9);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
            `;

            // Create error page
            const errorPage = document.createElement('div');
            errorPage.className = 'error-page';
            errorPage.style.cssText = `
                background: var(--bg-secondary);
                border-radius: 12px;
                padding: 40px;
                text-align: center;
                max-width: 500px;
            `;

            // Add content
            errorPage.innerHTML = `
                <div style="font-size: 64px; margin-bottom: 20px;">${pageConfig.icon}</div>
                <h2 style="margin-bottom: 10px;">${pageConfig.title}</h2>
                <p style="color: var(--text-secondary); margin-bottom: 30px;">${pageConfig.message}</p>
                <div class="error-page-actions" style="display: flex; gap: 10px; justify-content: center;"></div>
            `;

            // Add action buttons
            const actionsContainer = errorPage.querySelector('.error-page-actions');
            pageConfig.actions.forEach(action => {
                const btn = document.createElement('button');
                btn.className = 'btn btn-primary';
                btn.textContent = action.label;
                btn.onclick = action.action;
                actionsContainer.appendChild(btn);
            });

            overlay.appendChild(errorPage);
            document.body.appendChild(overlay);
        },

        // ===========================
        // HELPER METHODS
        // ===========================
        getRetryKey(errorInfo) {
            return `${errorInfo.type}_${errorInfo.message}`.substring(0, 100);
        },

        generateErrorId() {
            return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        },

        getBrowserInfo() {
            return {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                onLine: navigator.onLine,
                cookieEnabled: navigator.cookieEnabled
            };
        },

        getMemoryInfo() {
            if (performance.memory) {
                return {
                    usedJSHeapSize: Math.round(performance.memory.usedJSHeapSize / 1048576),
                    totalJSHeapSize: Math.round(performance.memory.totalJSHeapSize / 1048576),
                    jsHeapSizeLimit: Math.round(performance.memory.jsHeapSizeLimit / 1048576)
                };
            }
            return null;
        },

        groupBy(array, key) {
            return array.reduce((result, item) => {
                const group = item[key] || 'unknown';
                result[group] = (result[group] || 0) + 1;
                return result;
            }, {});
        },

        restoreAppState() {
            console.log('[ErrorRecovery] Attempting to restore app state');

            // Restore from last known good state
            const storage = this.app.getModule('storage');
            if (storage) {
                const lastGoodState = storage.get('last_good_state');
                if (lastGoodState) {
                    this.app.state = lastGoodState;
                }
            }
        },

        clearCorruptedData() {
            console.log('[ErrorRecovery] Clearing potentially corrupted data');

            // Clear suspicious cache entries
            const domCache = this.app.getModule('dom-cache');
            if (domCache) {
                domCache.invalidate();
            }
        },

        clearAndReload() {
            if (confirm('This will clear all application data. Continue?')) {
                localStorage.clear();
                sessionStorage.clear();
                location.reload();
            }
        },

        checkMaintenanceStatus() {
            // Check if maintenance is complete
            fetch('/api/status')
                .then(response => {
                    if (response.ok) {
                        location.reload();
                    }
                })
                .catch(() => {
                    setTimeout(() => this.checkMaintenanceStatus(), 5000);
                });
        },

        notifyRecoverySuccess(errorInfo) {
            console.log('[ErrorRecovery] Successfully recovered from error:', errorInfo.message);

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess('Issue resolved. Continuing normally.');
            }
        },

        sendToMonitoring(data) {
            // Send error data to monitoring service
            // This would be implemented based on your monitoring solution
            console.log('[ErrorRecovery] Sending to monitoring service:', data);
        },

        registerRecoveryHandlers() {
            // Register specific recovery handlers
            this.errorBoundary.registerHandler('network', (error) => {
                this.handleNetworkError(error);
            });

            this.errorBoundary.registerHandler('api', (error) => {
                this.handleApiError(error);
            });

            this.errorBoundary.registerHandler('module-init', (error) => {
                this.handleModuleError(error);
            });
        },

        handleNetworkError(error) {
            // Specific handling for network errors
            if (!navigator.onLine) {
                this.provideOfflineMode();
            }
        },

        handleApiError(error) {
            // Specific handling for API errors
            if (error.status === 503) {
                this.showCustomErrorPage({ type: 'maintenance' });
            }
        },

        handleModuleError(error) {
            // Specific handling for module errors
            const criticalModules = ['core/app', 'core/events', 'core/dom'];
            if (criticalModules.includes(error.module)) {
                this.showCustomErrorPage({ type: 'critical' });
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('error-recovery-enhancements', errorRecoveryEnhancements);
    }
})();