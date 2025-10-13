// Cleanup Manager Module
// Manages cleanup of event listeners and resources to prevent memory leaks

(function() {
    const cleanup = {
        name: 'cleanup',
        listeners: new Map(),
        intervals: new Set(),
        timeouts: new Set(),
        abortControllers: new Map(),
        observers: new Set(),
        domRefs: new WeakMap(),
        cleanupCallbacks: new Set(),

        init(app) {
            console.log('[Cleanup] Initializing cleanup manager');
            this.app = app;
            this.setupGlobalCleanup();
            return this;
        },

        setupGlobalCleanup() {
            // Clean up on page unload
            window.addEventListener('beforeunload', () => {
                this.cleanupAll();
            });
            
            // Clean up on page hide (mobile support)
            window.addEventListener('pagehide', () => {
                this.cleanupAll();
            });

            // Clean up on visibility change (for SPAs)
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    this.cleanupInactive();
                }
            });
            
            // Monitor memory usage and clean up if needed
            if (performance && performance.memory) {
                this.monitorMemoryUsage();
            }
        },
        
        monitorMemoryUsage() {
            const checkMemory = () => {
                if (performance.memory.usedJSHeapSize > performance.memory.jsHeapSizeLimit * 0.9) {
                    console.warn('[Cleanup] Memory usage high, triggering cleanup');
                    this.performMemoryCleanup();
                }
            };
            
            // Check every 30 seconds
            this.setInterval(checkMemory, 30000);
        },
        
        performMemoryCleanup() {
            // Clear caches
            this.clearCaches();
            
            // Remove old DOM references
            this.cleanupDOMRefs();
            
            // Trigger garbage collection if available
            if (window.gc) {
                window.gc();
            }
            
            // Notify modules to clean up
            if (this.app) {
                Object.keys(this.app.modules).forEach(moduleName => {
                    const module = this.app.modules[moduleName];
                    if (module && typeof module.cleanup === 'function') {
                        try {
                            module.cleanup();
                        } catch (e) {
                            console.error(`[Cleanup] Error cleaning module ${moduleName}:`, e);
                        }
                    }
                });
            }
        },

        // Track event listener with automatic cleanup
        addEventListener(element, event, handler, options = {}) {
            if (!element) return null;
            
            // Use WeakRef for element to prevent memory leaks
            const elementRef = new WeakRef(element);

            // Create abort controller for this listener
            const controller = new AbortController();
            const signal = controller.signal;

            // Add signal to options
            const enhancedOptions = { ...options, signal };
            
            // Wrap handler to check element validity
            const wrappedHandler = (e) => {
                const el = elementRef.deref();
                if (el) {
                    handler.call(el, e);
                } else {
                    // Element has been garbage collected
                    controller.abort();
                }
            };

            // Add the listener
            element.addEventListener(event, wrappedHandler, enhancedOptions);

            // Track for cleanup
            const listenerId = `${element.id || 'element'}_${event}_${Date.now()}`;
            this.listeners.set(listenerId, {
                elementRef,
                event,
                handler: wrappedHandler,
                controller,
                originalHandler: handler
            });

            // Return cleanup function
            return () => {
                controller.abort();
                this.listeners.delete(listenerId);
                const el = elementRef.deref();
                if (el) {
                    el.removeEventListener(event, wrappedHandler, enhancedOptions);
                }
            };
        },

        // Track interval with automatic cleanup
        setInterval(callback, delay) {
            const intervalId = setInterval(callback, delay);
            this.intervals.add(intervalId);

            // Return cleanup function
            return () => {
                clearInterval(intervalId);
                this.intervals.delete(intervalId);
            };
        },

        // Track timeout with automatic cleanup
        setTimeout(callback, delay) {
            const timeoutId = setTimeout(() => {
                callback();
                this.timeouts.delete(timeoutId);
            }, delay);

            this.timeouts.add(timeoutId);

            // Return cleanup function
            return () => {
                clearTimeout(timeoutId);
                this.timeouts.delete(timeoutId);
            };
        },

        // Clean up specific module's resources
        cleanupModule(moduleName) {
            console.log(`[Cleanup] Cleaning up module: ${moduleName}`);

            // Clean up listeners for this module
            this.listeners.forEach((listener, id) => {
                if (id.startsWith(moduleName)) {
                    listener.controller.abort();
                    this.listeners.delete(id);
                }
            });
        },

        // Clean up inactive resources
        cleanupInactive() {
            console.log('[Cleanup] Cleaning up inactive resources');

            // Clean up non-essential intervals when page is hidden
            this.intervals.forEach(intervalId => {
                // Keep only critical intervals
                clearInterval(intervalId);
            });
            this.intervals.clear();
        },

        // Clean up all resources
        cleanupAll() {
            console.log('[Cleanup] Cleaning up all resources');

            // Abort all listeners
            this.listeners.forEach(listener => {
                listener.controller.abort();
                const el = listener.elementRef?.deref?.();
                if (el && listener.handler) {
                    el.removeEventListener(listener.event, listener.handler);
                }
            });
            this.listeners.clear();

            // Clear all intervals
            this.intervals.forEach(intervalId => {
                clearInterval(intervalId);
            });
            this.intervals.clear();

            // Clear all timeouts
            this.timeouts.forEach(timeoutId => {
                clearTimeout(timeoutId);
            });
            this.timeouts.clear();
            
            // Disconnect all observers
            this.observers.forEach(observer => {
                if (observer.disconnect) {
                    observer.disconnect();
                }
            });
            this.observers.clear();
            
            // Run cleanup callbacks
            this.cleanupCallbacks.forEach(callback => {
                try {
                    callback();
                } catch (e) {
                    console.error('[Cleanup] Error in cleanup callback:', e);
                }
            });
            this.cleanupCallbacks.clear();
            
            // Clear DOM references
            this.domRefs = new WeakMap();
        },
        
        // Track DOM references with WeakMap to prevent leaks
        trackDOMRef(key, element) {
            if (element && element.nodeType) {
                this.domRefs.set(key, new WeakRef(element));
            }
        },
        
        getDOMRef(key) {
            const ref = this.domRefs.get(key);
            return ref ? ref.deref() : null;
        },
        
        // Track observers (MutationObserver, IntersectionObserver, etc.)
        trackObserver(observer) {
            this.observers.add(observer);
            return () => {
                observer.disconnect();
                this.observers.delete(observer);
            };
        },
        
        // Register a cleanup callback
        registerCleanupCallback(callback) {
            this.cleanupCallbacks.add(callback);
            return () => {
                this.cleanupCallbacks.delete(callback);
            };
        },
        
        // Clear caches
        clearCaches() {
            // Clear module caches if they exist
            if (this.app) {
                Object.values(this.app.modules).forEach(module => {
                    if (module.cache) {
                        module.cache.clear?.();
                    }
                });
            }
        },
        
        // Clean up old DOM references
        cleanupDOMRefs() {
            // WeakMap automatically handles cleanup
            // This is just for logging
            console.log('[Cleanup] DOM references cleaned');
        },

        // Get cleanup statistics
        getStats() {
            return {
                listeners: this.listeners.size,
                intervals: this.intervals.size,
                timeouts: this.timeouts.size,
                observers: this.observers.size,
                callbacks: this.cleanupCallbacks.size,
                memoryUsage: performance.memory ? {
                    used: Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB',
                    limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB'
                } : 'N/A'
            };
        },
        
        // Clean up a specific element and its children
        cleanupElement(element) {
            if (!element) return;
            
            // Remove all event listeners on this element
            this.listeners.forEach((listener, id) => {
                const el = listener.elementRef?.deref?.();
                if (el === element || (element.contains && element.contains(el))) {
                    listener.controller.abort();
                    this.listeners.delete(id);
                }
            });
            
            // Clear child element references
            element.querySelectorAll('*').forEach(child => {
                // Clear any data associated with child elements
                if (child.cleanup) {
                    child.cleanup();
                }
            });
            
            // Clear the element's content
            while (element.firstChild) {
                element.removeChild(element.firstChild);
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('cleanup', cleanup);
    }
})();