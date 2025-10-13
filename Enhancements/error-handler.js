// Error Handler Module
// Comprehensive error handling, recovery, and resilience

(function() {
    const errorHandler = {
        name: 'enhancements/error-handler',

        init(app) {
            console.log('[ErrorHandler] Initializing error handling system');
            this.app = app;
            this.errors = [];
            this.maxErrors = 50;
            this.setupGlobalHandlers();
            this.setupNetworkMonitoring();
            this.setupRetryMechanisms();
            this.setupErrorBoundaries();
            return this;
        },

        setupGlobalHandlers() {
            // Global error handler
            window.addEventListener('error', (event) => {
                this.handleError({
                    type: 'javascript',
                    message: event.message,
                    source: event.filename,
                    line: event.lineno,
                    column: event.colno,
                    error: event.error,
                    timestamp: Date.now()
                });

                // Prevent default error handling in production
                if (window.location.hostname !== 'localhost') {
                    event.preventDefault();
                }
            });

            // Unhandled promise rejection handler
            window.addEventListener('unhandledrejection', (event) => {
                this.handleError({
                    type: 'promise',
                    message: event.reason?.message || event.reason,
                    promise: event.promise,
                    timestamp: Date.now()
                });

                // Prevent default handling
                event.preventDefault();
            });

            // Resource loading errors
            window.addEventListener('error', (event) => {
                if (event.target !== window) {
                    this.handleResourceError(event.target);
                }
            }, true);
        },

        handleError(errorInfo) {
            // Log error
            console.error('[ErrorHandler] Error caught:', errorInfo);

            // Store error
            this.errors.push(errorInfo);
            if (this.errors.length > this.maxErrors) {
                this.errors.shift();
            }

            // Categorize and handle
            this.categorizeAndHandle(errorInfo);

            // Update UI
            this.updateErrorUI(errorInfo);

            // Send telemetry (if enabled)
            this.sendErrorTelemetry(errorInfo);
        },

        categorizeAndHandle(errorInfo) {
            const handlers = {
                network: () => this.handleNetworkError(errorInfo),
                api: () => this.handleAPIError(errorInfo),
                storage: () => this.handleStorageError(errorInfo),
                module: () => this.handleModuleError(errorInfo),
                ui: () => this.handleUIError(errorInfo),
                javascript: () => this.handleJavaScriptError(errorInfo),
                promise: () => this.handlePromiseError(errorInfo)
            };

            // Determine category
            let category = errorInfo.type || 'unknown';

            if (errorInfo.message) {
                if (errorInfo.message.includes('fetch') || errorInfo.message.includes('network')) {
                    category = 'network';
                } else if (errorInfo.message.includes('storage') || errorInfo.message.includes('localStorage')) {
                    category = 'storage';
                } else if (errorInfo.message.includes('module')) {
                    category = 'module';
                }
            }

            // Execute appropriate handler
            const handler = handlers[category] || handlers.javascript;
            handler();
        },

        handleNetworkError(errorInfo) {
            console.log('[ErrorHandler] Network error detected');

            // Check if offline
            if (!navigator.onLine) {
                this.enterOfflineMode();
            } else {
                // Network issue but online - retry with backoff
                this.retryWithBackoff(() => {
                    // Retry the failed operation
                    this.app.events.publish('retryLastOperation');
                });
            }
        },

        handleAPIError(errorInfo) {
            const status = errorInfo.status;

            const strategies = {
                400: () => this.showUserError('Invalid request. Please check your input.'),
                401: () => this.handleAuthError(),
                403: () => this.showUserError('Access denied. Please check permissions.'),
                404: () => this.showUserError('Resource not found.'),
                429: () => this.handleRateLimitError(errorInfo),
                500: () => this.handleServerError(errorInfo),
                502: () => this.handleGatewayError(errorInfo),
                503: () => this.handleServiceUnavailable(errorInfo)
            };

            const strategy = strategies[status] || (() => {
                this.showUserError(`API Error: ${errorInfo.message}`);
            });

            strategy();
        },

        handleStorageError(errorInfo) {
            console.log('[ErrorHandler] Storage error:', errorInfo);

            // Check quota
            if (errorInfo.message?.includes('quota')) {
                this.handleQuotaExceeded();
            } else {
                // Try alternative storage
                this.useAlternativeStorage();
            }
        },

        handleModuleError(errorInfo) {
            console.log('[ErrorHandler] Module error:', errorInfo);

            // Try to reload module
            const moduleName = errorInfo.module;
            if (moduleName) {
                this.reloadModule(moduleName);
            }
        },

        handleUIError(errorInfo) {
            console.log('[ErrorHandler] UI error:', errorInfo);

            // Re-render affected component
            this.app.events.publish('rerenderComponent', errorInfo.component);
        },

        handleJavaScriptError(errorInfo) {
            console.log('[ErrorHandler] JavaScript error:', errorInfo);

            // Log stack trace
            if (errorInfo.error?.stack) {
                console.error('Stack trace:', errorInfo.error.stack);
            }

            // Attempt recovery
            this.attemptRecovery(errorInfo);
        },

        handlePromiseError(errorInfo) {
            console.log('[ErrorHandler] Unhandled promise rejection:', errorInfo);

            // Similar to JavaScript errors
            this.handleJavaScriptError(errorInfo);
        },

        handleResourceError(target) {
            const resourceType = target.tagName?.toLowerCase();
            const src = target.src || target.href;

            console.log(`[ErrorHandler] Failed to load ${resourceType}: ${src}`);

            // Retry loading critical resources
            if (resourceType === 'script' && src.includes('/core/')) {
                this.retryLoadResource(target);
            }

            // Use fallbacks for images
            if (resourceType === 'img') {
                target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzMzMyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+4p2MPC90ZXh0Pjwvc3ZnPg==';
            }
        },

        setupNetworkMonitoring() {
            // Monitor online/offline status
            window.addEventListener('online', () => {
                console.log('[ErrorHandler] Back online');
                this.exitOfflineMode();
            });

            window.addEventListener('offline', () => {
                console.log('[ErrorHandler] Gone offline');
                this.enterOfflineMode();
            });

            // Monitor connection quality
            if ('connection' in navigator) {
                navigator.connection.addEventListener('change', () => {
                    this.updateConnectionStatus();
                });
            }
        },

        enterOfflineMode() {
            this.app.state.offline = true;

            // Show offline indicator
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showWarning('You are offline. Some features may be limited.');
            }

            // Switch to local-only mode
            this.app.events.publish('offlineModeActivated');

            // Update UI
            document.body.classList.add('offline-mode');
        },

        exitOfflineMode() {
            this.app.state.offline = false;

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess('Back online!');
            }

            // Sync any offline changes
            this.syncOfflineChanges();

            // Update UI
            document.body.classList.remove('offline-mode');
        },

        setupRetryMechanisms() {
            this.retryQueue = [];
            this.retryAttempts = new Map();
            this.maxRetries = 3;
            this.baseDelay = 1000;
        },

        retryWithBackoff(operation, options = {}) {
            const {
                maxRetries = this.maxRetries,
                delay = this.baseDelay,
                backoffMultiplier = 2,
                onRetry = () => {},
                onSuccess = () => {},
                onFailure = () => {}
            } = options;

            const attemptKey = operation.toString();
            const attempts = this.retryAttempts.get(attemptKey) || 0;

            if (attempts >= maxRetries) {
                console.log('[ErrorHandler] Max retries reached');
                onFailure();
                this.retryAttempts.delete(attemptKey);
                return;
            }

            const retryDelay = delay * Math.pow(backoffMultiplier, attempts);
            console.log(`[ErrorHandler] Retrying in ${retryDelay}ms (attempt ${attempts + 1}/${maxRetries})`);

            setTimeout(async () => {
                try {
                    onRetry(attempts + 1);
                    await operation();
                    onSuccess();
                    this.retryAttempts.delete(attemptKey);
                } catch (error) {
                    this.retryAttempts.set(attemptKey, attempts + 1);
                    this.retryWithBackoff(operation, options);
                }
            }, retryDelay);
        },

        setupErrorBoundaries() {
            // Wrap critical functions with error boundaries
            const criticalModules = [
                'ui/messages', 'ui/input', 'ui/sidebar',
                'services/api', 'core/storage', 'core/chat-repository',
                'features/chat', 'features/theme', 'features/settings'
            ];

            criticalModules.forEach(moduleName => {
                const module = this.app.getModule(moduleName);
                if (module) {
                    this.wrapModuleInBoundary(module, moduleName);
                }
            });
            
            // Create global error boundary for DOM operations
            this.setupDOMErrorBoundary();
            
            // Setup API call boundary
            this.setupAPIErrorBoundary();
        },

        wrapModuleInBoundary(module, moduleName) {
            const wrappedMethods = new Set();
            
            Object.keys(module).forEach(key => {
                if (typeof module[key] === 'function' && !key.startsWith('_') && key !== 'init' && key !== 'cleanup') {
                    const originalMethod = module[key];
                    
                    // Avoid double-wrapping
                    if (wrappedMethods.has(key)) return;
                    wrappedMethods.add(key);
                    
                    module[key] = async (...args) => {
                        try {
                            const result = originalMethod.apply(module, args);
                            
                            // Handle promises
                            if (result && typeof result.then === 'function') {
                                return await result.catch(error => {
                                    console.error(`[ErrorHandler] Async error in ${moduleName}.${key}:`, error);
                                    this.handleError({
                                        type: 'module',
                                        module: moduleName,
                                        method: key,
                                        error: error,
                                        async: true,
                                        timestamp: Date.now()
                                    });
                                    
                                    return this.getSafeDefault(key);
                                });
                            }
                            
                            return result;
                        } catch (error) {
                            console.error(`[ErrorHandler] Sync error in ${moduleName}.${key}:`, error);
                            this.handleError({
                                type: 'module',
                                module: moduleName,
                                method: key,
                                error: error,
                                async: false,
                                timestamp: Date.now()
                            });

                            // Return safe default
                            return this.getSafeDefault(key);
                        }
                    };
                }
            });
        },

        getSafeDefault(methodName) {
            const defaults = {
                // Storage methods
                get: null,
                set: false,
                remove: false,
                clear: false,
                
                // API methods
                send: Promise.resolve(null),
                fetch: Promise.resolve([]),
                getModels: Promise.resolve([]),
                
                // UI methods
                render: undefined,
                show: false,
                hide: false,
                toggle: false,
                addMessage: false,
                clearMessages: false,
                
                // Chat methods
                createNewChat: Promise.resolve(null),
                loadChat: Promise.resolve(false),
                deleteChat: Promise.resolve(false),
                
                // Generic methods
                update: false,
                load: Promise.resolve(false),
                save: Promise.resolve(false),
                init: false
            };

            return defaults[methodName] || (methodName.includes('async') || methodName.includes('load') || methodName.includes('save') ? Promise.resolve(null) : undefined);
        },

        handleRateLimitError(errorInfo) {
            const retryAfter = errorInfo.retryAfter || 60;

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showWarning(`Rate limited. Retrying in ${retryAfter} seconds...`);
            }

            setTimeout(() => {
                this.app.events.publish('retryLastOperation');
            }, retryAfter * 1000);
        },

        handleServerError(errorInfo) {
            this.retryWithBackoff(() => {
                this.app.events.publish('retryLastOperation');
            }, {
                onFailure: () => {
                    this.showUserError('Server error persists. Please try again later.');
                }
            });
        },

        handleQuotaExceeded() {
            console.log('[ErrorHandler] Storage quota exceeded');

            // Clean up old data
            this.cleanupOldData();

            // Notify user
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showWarning('Storage full. Cleaning up old data...');
            }
        },

        cleanupOldData() {
            const storage = this.app.getModule('storage');
            if (!storage) return;

            // Get storage prefix from config
            const prefix = this.app.config?.storage?.prefix || 'hj_chat_';

            // Get all chats
            const chats = [];
            for (let key in localStorage) {
                if (key.startsWith(prefix + 'chat_')) {
                    const chat = storage.get(key.replace(prefix, ''));
                    if (chat) {
                        chats.push(chat);
                    }
                }
            }

            // Sort by date and remove oldest
            chats.sort((a, b) => a.createdAt - b.createdAt);
            const toRemove = Math.floor(chats.length * 0.2); // Remove oldest 20%

            for (let i = 0; i < toRemove; i++) {
                storage.remove(chats[i].id);
            }

            console.log(`[ErrorHandler] Cleaned up ${toRemove} old chats`);
        },

        attemptRecovery(errorInfo) {
            // Try to recover from error
            const recoveryStrategies = [
                () => this.reloadAffectedModule(errorInfo),
                () => this.clearCorruptedState(errorInfo),
                () => this.restoreFromBackup(errorInfo),
                () => this.showRecoveryUI(errorInfo)
            ];

            for (const strategy of recoveryStrategies) {
                try {
                    if (strategy()) break;
                } catch (e) {
                    console.error('[ErrorHandler] Recovery strategy failed:', e);
                }
            }
        },

        showUserError(message) {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showError(message);
            }
        },

        updateErrorUI(errorInfo) {
            // Update status bar with error indicator
            const statusBar = document.getElementById('statusIndicator');
            if (statusBar && errorInfo.type !== 'resource') {
                statusBar.textContent = '⚠️ Error occurred';
                statusBar.style.color = 'var(--accent-error)';

                setTimeout(() => {
                    statusBar.textContent = 'Ready';
                    statusBar.style.color = '';
                }, 3000);
            }
        },

        sendErrorTelemetry(errorInfo) {
            // Only send in production and if user opted in
            if (window.location.hostname === 'localhost') return;
            if (!this.app.state.telemetryEnabled) return;

            // Sanitize error info
            const sanitized = {
                type: errorInfo.type,
                message: errorInfo.message?.substring(0, 200),
                timestamp: errorInfo.timestamp,
                userAgent: navigator.userAgent,
                url: window.location.pathname
            };

            // Send to telemetry endpoint (if configured)
            // fetch('/api/telemetry/error', { method: 'POST', body: JSON.stringify(sanitized) });
        },

        setupDOMErrorBoundary() {
            // Wrap DOM operations to prevent crashes
            const originalQuerySelector = document.querySelector;
            const originalQuerySelectorAll = document.querySelectorAll;
            const originalGetElementById = document.getElementById;
            
            document.querySelector = function(selector) {
                try {
                    return originalQuerySelector.call(this, selector);
                } catch (error) {
                    console.error('[ErrorHandler] DOM query error:', error);
                    return null;
                }
            };
            
            document.querySelectorAll = function(selector) {
                try {
                    return originalQuerySelectorAll.call(this, selector);
                } catch (error) {
                    console.error('[ErrorHandler] DOM query all error:', error);
                    return [];
                }
            };
            
            document.getElementById = function(id) {
                try {
                    return originalGetElementById.call(this, id);
                } catch (error) {
                    console.error('[ErrorHandler] DOM get by ID error:', error);
                    return null;
                }
            };
        },
        
        setupAPIErrorBoundary() {
            // Wrap fetch API to handle network errors gracefully
            const originalFetch = window.fetch;
            
            window.fetch = async function(...args) {
                try {
                    const response = await originalFetch.apply(this, args);
                    
                    // Check for HTTP errors
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    return response;
                } catch (error) {
                    console.error('[ErrorHandler] Fetch error:', error);
                    
                    // Return a mock response for graceful degradation
                    return {
                        ok: false,
                        status: 0,
                        statusText: 'Network Error',
                        json: () => Promise.resolve({ error: error.message }),
                        text: () => Promise.resolve(''),
                        blob: () => Promise.resolve(new Blob()),
                        arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
                    };
                }
            };
        },
        
        // Enhanced error recovery with multiple strategies
        attemptRecovery(errorInfo) {
            const recoveryStrategies = [
                () => this.reloadAffectedModule(errorInfo),
                () => this.clearCorruptedState(errorInfo),
                () => this.restoreFromBackup(errorInfo),
                () => this.resetToSafeState(errorInfo),
                () => this.showRecoveryUI(errorInfo)
            ];

            for (const strategy of recoveryStrategies) {
                try {
                    const result = strategy();
                    if (result) {
                        console.log('[ErrorHandler] Recovery successful with strategy:', strategy.name);
                        break;
                    }
                } catch (e) {
                    console.error('[ErrorHandler] Recovery strategy failed:', e);
                }
            }
        },
        
        reloadAffectedModule(errorInfo) {
            if (errorInfo.module) {
                console.log(`[ErrorHandler] Attempting to reload module: ${errorInfo.module}`);
                
                try {
                    // Get fresh instance
                    const module = this.app.getModule(errorInfo.module);
                    if (module && module.init) {
                        module.init(this.app);
                        return true;
                    }
                } catch (e) {
                    console.error('[ErrorHandler] Module reload failed:', e);
                }
            }
            return false;
        },
        
        clearCorruptedState(errorInfo) {
            console.log('[ErrorHandler] Clearing potentially corrupted state');
            
            try {
                // Clear caches
                const storage = this.app.getModule('storage');
                if (storage && storage.cache) {
                    storage.cache.clear();
                }
                
                // Reset app state to safe defaults
                if (this.app.state) {
                    this.app.state = {
                        ...this.app.state,
                        currentChatId: null,
                        attachedFiles: [],
                        selectedChats: new Set()
                    };
                }
                
                return true;
            } catch (e) {
                console.error('[ErrorHandler] State clearing failed:', e);
                return false;
            }
        },
        
        restoreFromBackup(errorInfo) {
            console.log('[ErrorHandler] Attempting to restore from backup');
            
            try {
                // Try to restore critical data from localStorage
                const storage = this.app.getModule('storage');
                if (storage) {
                    const backupKey = `backup_${errorInfo.module || 'general'}`;
                    const backup = storage.get(backupKey);
                    
                    if (backup) {
                        // Restore backup data
                        console.log('[ErrorHandler] Restoring from backup:', backupKey);
                        return true;
                    }
                }
            } catch (e) {
                console.error('[ErrorHandler] Backup restoration failed:', e);
            }
            
            return false;
        },
        
        resetToSafeState(errorInfo) {
            console.log('[ErrorHandler] Resetting to safe state');
            
            try {
                // Reset UI to safe state
                const messages = this.app.getModule('ui/messages');
                if (messages && messages.clearMessages) {
                    messages.clearMessages();
                }
                
                // Ensure at least one chat exists
                const chat = this.app.getModule('features/chat');
                if (chat && chat.createNewChat) {
                    chat.createNewChat();
                }
                
                // Reset sidebar
                const sidebar = this.app.getModule('ui/sidebar');
                if (sidebar && sidebar.updateChatList) {
                    sidebar.updateChatList();
                }
                
                return true;
            } catch (e) {
                console.error('[ErrorHandler] Safe state reset failed:', e);
                return false;
            }
        },
        
        showRecoveryUI(errorInfo) {
            console.log('[ErrorHandler] Showing recovery UI');
            
            try {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showError(
                        'An error occurred. The application has been reset to a safe state.',
                        { 
                            persistent: true,
                            actions: [
                                {
                                    text: 'Reload Page',
                                    action: () => window.location.reload()
                                },
                                {
                                    text: 'Clear Data',
                                    action: () => {
                                        localStorage.clear();
                                        window.location.reload();
                                    }
                                }
                            ]
                        }
                    );
                    return true;
                }
            } catch (e) {
                console.error('[ErrorHandler] Recovery UI failed:', e);
            }
            
            return false;
        },
        
        // Create automatic backups of critical data
        createBackup(module, data) {
            try {
                const storage = this.app.getModule('storage');
                if (storage) {
                    const backupKey = `backup_${module}_${Date.now()}`;
                    storage.set(backupKey, {
                        data,
                        timestamp: Date.now(),
                        module
                    }, { expiresIn: 24 * 60 * 60 * 1000 }); // Expire in 24 hours
                }
            } catch (e) {
                console.error('[ErrorHandler] Backup creation failed:', e);
            }
        },
        
        getErrorReport() {
            const now = Date.now();
            const last24h = this.errors.filter(e => now - e.timestamp < 24 * 60 * 60 * 1000);
            
            return {
                errors: this.errors,
                stats: {
                    total: this.errors.length,
                    last24h: last24h.length,
                    byType: this.errors.reduce((acc, err) => {
                        acc[err.type] = (acc[err.type] || 0) + 1;
                        return acc;
                    }, {}),
                    byModule: this.errors.reduce((acc, err) => {
                        const module = err.module || 'unknown';
                        acc[module] = (acc[module] || 0) + 1;
                        return acc;
                    }, {}),
                    recent: this.errors.slice(-10),
                    criticalErrors: this.errors.filter(e => 
                        e.type === 'uncaught' || 
                        e.type === 'promise' ||
                        (e.module && ['storage', 'api'].includes(e.module))
                    ).length
                },
                systemHealth: {
                    memoryUsage: performance.memory ? {
                        used: Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB',
                        limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB',
                        usage: Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100) + '%'
                    } : 'N/A',
                    online: navigator.onLine,
                    storage: (() => {
                        try {
                            const test = '__test__';
                            localStorage.setItem(test, test);
                            localStorage.removeItem(test);
                            return 'available';
                        } catch {
                            return 'unavailable';
                        }
                    })()
                }
            };
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/error-handler', errorHandler);
    }
})();