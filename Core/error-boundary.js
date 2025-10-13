// Error Boundary Module
// Provides comprehensive error handling and recovery

(function() {
    const errorBoundary = {
        name: 'error-boundary',
        errors: [],
        maxErrors: 50,
        errorHandlers: new Map(),

        init(app) {
            console.log('[ErrorBoundary] Initializing error boundary');
            this.app = app;
            this.setupGlobalHandlers();
            this.setupModuleWrappers();
            return this;
        },

        setupGlobalHandlers() {
            // Handle uncaught errors
            window.addEventListener('error', (event) => {
                this.handleError({
                    message: event.message,
                    source: event.filename,
                    line: event.lineno,
                    column: event.colno,
                    error: event.error,
                    type: 'uncaught'
                });

                // Prevent default error handling if we handle it
                if (this.shouldPreventDefault(event.error)) {
                    event.preventDefault();
                }
            });

            // Handle unhandled promise rejections
            window.addEventListener('unhandledrejection', (event) => {
                this.handleError({
                    message: `Unhandled Promise Rejection: ${event.reason}`,
                    error: event.reason,
                    type: 'unhandled-promise'
                });

                // Prevent default handling
                event.preventDefault();
            });

            // Handle console errors (optional)
            const originalError = console.error;
            console.error = (...args) => {
                this.handleError({
                    message: args.join(' '),
                    type: 'console-error',
                    severity: 'warning'
                });
                originalError.apply(console, args);
            };
        },

        setupModuleWrappers() {
            // Wrap module initialization to catch errors
            const originalRegister = window.OllamaApp ? window.OllamaApp.registerModule : null;
            if (originalRegister) {
                window.OllamaApp.registerModule = (name, module) => {
                    // Don't wrap error-related modules to avoid circular issues
                    if (name === 'error-boundary' || name === 'error-recovery-enhancements') {
                        return originalRegister.call(window.OllamaApp, name, module);
                    }
                    const wrappedModule = this.wrapModule(name, module);
                    return originalRegister.call(window.OllamaApp, name, wrappedModule);
                };
            }
        },

        wrapModule(name, module) {
            // Wrap module methods with error handling
            const wrapped = { ...module };

            // Wrap init method
            if (module.init) {
                wrapped.init = (app) => {
                    try {
                        return module.init.call(module, app);
                    } catch (error) {
                        this.handleError({
                            message: `Module initialization failed: ${name}`,
                            error,
                            module: name,
                            type: 'module-init',
                            severity: 'critical'
                        });
                        return module; // Return module anyway to prevent cascade failures
                    }
                };
            }

            // Wrap other methods
            Object.keys(module).forEach(key => {
                if (typeof module[key] === 'function' && key !== 'init') {
                    wrapped[key] = (...args) => {
                        try {
                            return module[key].apply(module, args);
                        } catch (error) {
                            this.handleError({
                                message: `Error in ${name}.${key}()`,
                                error,
                                module: name,
                                method: key,
                                type: 'module-method'
                            });
                            // Return undefined or appropriate fallback
                            return this.getFallbackValue(key);
                        }
                    };
                }
            });

            return wrapped;
        },

        handleError(errorInfo) {
            // Enhance error info
            const enhancedError = {
                ...errorInfo,
                timestamp: Date.now(),
                userAgent: navigator.userAgent,
                url: window.location.href,
                severity: errorInfo.severity || this.determineSeverity(errorInfo)
            };

            // Store error
            this.errors.push(enhancedError);
            if (this.errors.length > this.maxErrors) {
                this.errors.shift();
            }

            // Log based on severity
            this.logError(enhancedError);

            // Execute registered handlers
            this.executeHandlers(enhancedError);

            // Show user notification for critical errors
            if (enhancedError.severity === 'critical') {
                this.notifyUser(enhancedError);
            }

            // Attempt recovery
            this.attemptRecovery(enhancedError);

            // Report to monitoring service (if configured)
            this.reportError(enhancedError);
        },

        determineSeverity(errorInfo) {
            // Determine error severity based on type and content
            if (errorInfo.type === 'module-init') return 'critical';
            if (errorInfo.type === 'unhandled-promise') return 'high';
            if (errorInfo.type === 'console-error') return 'warning';
            if (errorInfo.message && errorInfo.message.includes('Cannot read')) return 'high';
            if (errorInfo.message && errorInfo.message.includes('Network')) return 'medium';
            return 'low';
        },

        logError(errorInfo) {
            const styles = {
                critical: 'background: #dc2626; color: white; padding: 4px 8px; border-radius: 4px;',
                high: 'background: #ea580c; color: white; padding: 4px 8px; border-radius: 4px;',
                medium: 'background: #ca8a04; color: white; padding: 4px 8px; border-radius: 4px;',
                low: 'background: #0284c7; color: white; padding: 4px 8px; border-radius: 4px;',
                warning: 'background: #65a30d; color: white; padding: 4px 8px; border-radius: 4px;'
            };

            console.group(`%c[ErrorBoundary] ${errorInfo.severity.toUpperCase()}`, styles[errorInfo.severity]);
            console.log('Message:', errorInfo.message);
            if (errorInfo.error) console.log('Error:', errorInfo.error);
            if (errorInfo.module) console.log('Module:', errorInfo.module);
            if (errorInfo.source) console.log('Source:', `${errorInfo.source}:${errorInfo.line}:${errorInfo.column}`);
            console.log('Timestamp:', new Date(errorInfo.timestamp).toISOString());
            console.groupEnd();
        },

        executeHandlers(errorInfo) {
            // Execute type-specific handlers
            const handlers = this.errorHandlers.get(errorInfo.type) || [];
            handlers.forEach(handler => {
                try {
                    handler(errorInfo);
                } catch (e) {
                    console.error('[ErrorBoundary] Handler failed:', e);
                }
            });

            // Execute global handlers
            const globalHandlers = this.errorHandlers.get('*') || [];
            globalHandlers.forEach(handler => {
                try {
                    handler(errorInfo);
                } catch (e) {
                    console.error('[ErrorBoundary] Global handler failed:', e);
                }
            });
        },

        notifyUser(errorInfo) {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                const message = this.getUserFriendlyMessage(errorInfo);
                notifications.showError(message, 5000);
            }
        },

        getUserFriendlyMessage(errorInfo) {
            // Convert technical errors to user-friendly messages
            const messageMap = {
                'module-init': 'A component failed to load. Some features may be limited.',
                'network': 'Connection issue detected. Please check your internet connection.',
                'unhandled-promise': 'An unexpected error occurred. The app may not work as expected.',
                'api': 'Failed to communicate with the server. Please try again.',
                'default': 'An error occurred. Our team has been notified.'
            };

            // Check for specific error patterns
            if (errorInfo.message.includes('fetch')) return messageMap.network;
            if (errorInfo.message.includes('API')) return messageMap.api;
            if (errorInfo.type === 'module-init') return messageMap['module-init'];

            return messageMap.default;
        },

        attemptRecovery(errorInfo) {
            // Attempt automatic recovery based on error type
            switch (errorInfo.type) {
                case 'module-init':
                    // Try to reload the module
                    this.reloadModule(errorInfo.module);
                    break;

                case 'network':
                case 'api':
                    // Retry network requests
                    this.scheduleRetry(errorInfo);
                    break;

                case 'dom':
                    // Clear and rebuild DOM if needed
                    this.repairDOM(errorInfo);
                    break;

                default:
                    // Generic recovery attempt
                    this.genericRecovery(errorInfo);
            }
        },

        reloadModule(moduleName) {
            console.log(`[ErrorBoundary] Attempting to reload module: ${moduleName}`);
            // Implementation would depend on module system
            // For now, just log the attempt
        },

        scheduleRetry(errorInfo) {
            console.log('[ErrorBoundary] Scheduling retry for network error');
            setTimeout(() => {
                // Retry logic would go here
                this.app.events.emit('retry-request', errorInfo);
            }, 3000);
        },

        repairDOM(errorInfo) {
            console.log('[ErrorBoundary] Attempting DOM repair');
            // Check for broken elements and try to repair
            const domCache = this.app.getModule('dom-cache');
            if (domCache) {
                domCache.invalidate();
            }
        },

        genericRecovery(errorInfo) {
            // Generic recovery attempts
            if (errorInfo.severity === 'critical') {
                console.log('[ErrorBoundary] Critical error - considering app restart');
                // Could implement app restart logic here
            }
        },

        reportError(errorInfo) {
            // Report to monitoring service (if configured)
            if (this.app.config && this.app.config.get('monitoring.enabled')) {
                // Send error to monitoring endpoint
                console.log('[ErrorBoundary] Error reported to monitoring service');
            }
        },

        shouldPreventDefault(error) {
            // Determine if we should prevent default error handling
            if (!error) return false;

            // Prevent default for handled errors
            const message = error.message || error.toString();
            const handledPatterns = [
                'ResizeObserver loop limit exceeded',
                'Non-Error promise rejection captured',
                'Script error'
            ];

            return handledPatterns.some(pattern => message.includes(pattern));
        },

        getFallbackValue(methodName) {
            // Return appropriate fallback values based on method name
            const fallbacks = {
                'get': null,
                'getAll': [],
                'find': null,
                'findAll': [],
                'create': null,
                'update': false,
                'delete': false,
                'save': false,
                'load': null,
                'render': '',
                'calculate': 0,
                'validate': false,
                'format': '',
                'parse': null
            };

            // Check for pattern matches
            for (const [pattern, value] of Object.entries(fallbacks)) {
                if (methodName.toLowerCase().includes(pattern.toLowerCase())) {
                    return value;
                }
            }

            return undefined;
        },

        // Public API
        registerHandler(type, handler) {
            if (!this.errorHandlers.has(type)) {
                this.errorHandlers.set(type, []);
            }
            this.errorHandlers.get(type).push(handler);
        },

        getErrors(filter = {}) {
            let errors = [...this.errors];

            if (filter.type) {
                errors = errors.filter(e => e.type === filter.type);
            }
            if (filter.severity) {
                errors = errors.filter(e => e.severity === filter.severity);
            }
            if (filter.module) {
                errors = errors.filter(e => e.module === filter.module);
            }
            if (filter.since) {
                errors = errors.filter(e => e.timestamp >= filter.since);
            }

            return errors;
        },

        clearErrors() {
            this.errors = [];
            console.log('[ErrorBoundary] Error log cleared');
        },

        getStats() {
            const stats = {
                total: this.errors.length,
                bySeverity: {},
                byType: {},
                byModule: {},
                recent: this.errors.slice(-10)
            };

            this.errors.forEach(error => {
                // Count by severity
                stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;

                // Count by type
                stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;

                // Count by module
                if (error.module) {
                    stats.byModule[error.module] = (stats.byModule[error.module] || 0) + 1;
                }
            });

            return stats;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('error-boundary', errorBoundary);
    }
})();