/**
 * Performance Optimization Utility
 *
 * Implements lazy loading, code splitting, and bundle optimization
 */

(function() {
    'use strict';

    const PerformanceOptimizer = {
        name: 'utils/performance-optimizer',

        // Module cache
        moduleCache: new Map(),

        // Lazy load queue
        lazyLoadQueue: [],

        // Performance metrics
        metrics: {
            moduleLoadTimes: {},
            totalModules: 0,
            lazyLoaded: 0
        },

        init(app) {
            console.log('[PerformanceOptimizer] Initializing performance optimizations');
            this.app = app;
            this.setupIntersectionObserver();
            this.setupIdleCallback();
            return this;
        },

        /**
         * Lazy load a module only when needed
         */
        async lazyLoad(modulePath, onLoad) {
            const startTime = performance.now();

            // Check cache first
            if (this.moduleCache.has(modulePath)) {
                console.log(`[PerformanceOptimizer] Module ${modulePath} loaded from cache`);
                const module = this.moduleCache.get(modulePath);
                if (onLoad) onLoad(module);
                return module;
            }

            try {
                // Dynamic import
                const module = await import(modulePath);

                // Cache the module
                this.moduleCache.set(modulePath, module);

                // Record metrics
                const loadTime = performance.now() - startTime;
                this.metrics.moduleLoadTimes[modulePath] = loadTime;
                this.metrics.lazyLoaded++;

                console.log(`[PerformanceOptimizer] Module ${modulePath} loaded in ${loadTime.toFixed(2)}ms`);

                if (onLoad) onLoad(module);
                return module;
            } catch (error) {
                console.error(`[PerformanceOptimizer] Failed to load module ${modulePath}:`, error);
                throw error;
            }
        },

        /**
         * Preload critical resources
         */
        preloadCritical(resources) {
            resources.forEach(resource => {
                const link = document.createElement('link');
                link.rel = 'preload';

                if (resource.endsWith('.js')) {
                    link.as = 'script';
                } else if (resource.endsWith('.css')) {
                    link.as = 'style';
                } else if (resource.match(/\.(png|jpg|jpeg|gif|webp)$/)) {
                    link.as = 'image';
                }

                link.href = resource;
                document.head.appendChild(link);
            });

            console.log(`[PerformanceOptimizer] Preloaded ${resources.length} critical resources`);
        },

        /**
         * Defer non-critical resources
         */
        deferNonCritical(callback, priority = 'low') {
            if ('requestIdleCallback' in window) {
                requestIdleCallback(callback, {
                    timeout: priority === 'high' ? 1000 : 5000
                });
            } else {
                setTimeout(callback, priority === 'high' ? 100 : 1000);
            }
        },

        /**
         * Setup Intersection Observer for lazy loading images
         */
        setupIntersectionObserver() {
            if ('IntersectionObserver' in window) {
                this.imageObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            const img = entry.target;
                            if (img.dataset.src) {
                                img.src = img.dataset.src;
                                img.removeAttribute('data-src');
                                this.imageObserver.unobserve(img);
                            }
                        }
                    });
                }, {
                    rootMargin: '50px 0px',
                    threshold: 0.01
                });
            }
        },

        /**
         * Setup idle callback for background tasks
         */
        setupIdleCallback() {
            if ('requestIdleCallback' in window) {
                console.log('[PerformanceOptimizer] Idle callback support detected');
            } else {
                console.warn('[PerformanceOptimizer] Idle callback not supported, using setTimeout fallback');
            }
        },

        /**
         * Lazy load images when they come into view
         */
        lazyLoadImage(img) {
            if (this.imageObserver && img.dataset.src) {
                this.imageObserver.observe(img);
            }
        },

        /**
         * Debounce function calls
         */
        debounce(func, wait = 300) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        },

        /**
         * Throttle function calls
         */
        throttle(func, limit = 100) {
            let inThrottle;
            return function(...args) {
                if (!inThrottle) {
                    func.apply(this, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        },

        /**
         * Batch DOM updates
         */
        batchUpdate(updates) {
            requestAnimationFrame(() => {
                updates.forEach(update => update());
            });
        },

        /**
         * Virtual scrolling helper
         */
        createVirtualScroller(container, items, renderItem, itemHeight = 50) {
            const visibleCount = Math.ceil(container.clientHeight / itemHeight);
            const buffer = 5;
            let scrollTop = 0;

            const render = this.throttle(() => {
                const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
                const endIndex = Math.min(items.length, startIndex + visibleCount + (buffer * 2));

                // Clear container
                container.innerHTML = '';

                // Set container height
                container.style.height = `${items.length * itemHeight}px`;
                container.style.position = 'relative';

                // Render visible items
                for (let i = startIndex; i < endIndex; i++) {
                    const item = renderItem(items[i], i);
                    item.style.position = 'absolute';
                    item.style.top = `${i * itemHeight}px`;
                    item.style.height = `${itemHeight}px`;
                    container.appendChild(item);
                }
            }, 50);

            container.addEventListener('scroll', () => {
                scrollTop = container.scrollTop;
                render();
            });

            render();
        },

        /**
         * Get performance metrics
         */
        getMetrics() {
            return {
                ...this.metrics,
                cacheSize: this.moduleCache.size,
                averageLoadTime: Object.values(this.metrics.moduleLoadTimes).reduce((a, b) => a + b, 0) /
                    Object.keys(this.metrics.moduleLoadTimes).length || 0
            };
        },

        /**
         * Clear module cache (useful for development)
         */
        clearCache() {
            this.moduleCache.clear();
            console.log('[PerformanceOptimizer] Module cache cleared');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/performance-optimizer', PerformanceOptimizer);
    }

    // Export globally
    window.PerformanceOptimizer = PerformanceOptimizer;
})();
