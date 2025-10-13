// Performance Monitor Module
// Tracks and reports performance metrics

(function() {
    const performanceMonitor = {
        name: 'performance-monitor',
        metrics: new Map(),
        observers: new Map(),

        init(app) {
            console.log('[PerformanceMonitor] Initializing performance monitoring');
            this.app = app;
            this.setupObservers();
            this.trackInitialMetrics();
            return this;
        },

        setupObservers() {
            // Observer for long tasks
            if ('PerformanceObserver' in window && window.PerformanceObserver) {
                try {
                    // Observe long tasks (>50ms)
                    const longTaskObserver = new PerformanceObserver((list) => {
                        for (const entry of list.getEntries()) {
                            this.recordMetric('longTask', {
                                duration: entry.duration,
                                startTime: entry.startTime,
                                name: entry.name
                            });

                            if (entry.duration > 100) {
                                console.warn(`[PerformanceMonitor] Long task detected: ${entry.duration}ms`);
                            }
                        }
                    });

                    // Only observe if supported
                    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
                        longTaskObserver.observe({ entryTypes: ['longtask'] });
                        this.observers.set('longtask', longTaskObserver);
                    }
                } catch (e) {
                    console.log('[PerformanceMonitor] Long task observer not supported');
                }

                // Observe layout shifts
                try {
                    const layoutShiftObserver = new PerformanceObserver((list) => {
                        let cls = 0;
                        for (const entry of list.getEntries()) {
                            if (!entry.hadRecentInput) {
                                cls += entry.value;
                            }
                        }
                        this.recordMetric('layoutShift', { value: cls });
                    });

                    if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
                        layoutShiftObserver.observe({ entryTypes: ['layout-shift'] });
                        this.observers.set('layout-shift', layoutShiftObserver);
                    }
                } catch (e) {
                    console.log('[PerformanceMonitor] Layout shift observer not supported');
                }
            }
        },

        trackInitialMetrics() {
            // Track page load performance
            if (window.performance && window.performance.timing) {
                const timing = window.performance.timing;
                const loadTime = timing.loadEventEnd - timing.navigationStart;
                const domReadyTime = timing.domContentLoadedEventEnd - timing.navigationStart;
                const firstPaintTime = this.getFirstPaintTime();

                this.recordMetric('pageLoad', {
                    total: loadTime,
                    domReady: domReadyTime,
                    firstPaint: firstPaintTime
                });

                console.log(`[PerformanceMonitor] Page load: ${loadTime}ms, DOM ready: ${domReadyTime}ms`);
            }

            // Track memory usage if available
            this.trackMemoryUsage();
        },

        getFirstPaintTime() {
            if (window.performance && window.performance.getEntriesByType) {
                const paintEntries = window.performance.getEntriesByType('paint');
                const firstPaint = paintEntries.find(entry => entry.name === 'first-paint');
                return firstPaint ? firstPaint.startTime : 0;
            }
            return 0;
        },

        trackMemoryUsage() {
            if (performance.memory) {
                const memoryInfo = {
                    usedJSHeapSize: Math.round(performance.memory.usedJSHeapSize / 1048576), // Convert to MB
                    totalJSHeapSize: Math.round(performance.memory.totalJSHeapSize / 1048576),
                    jsHeapSizeLimit: Math.round(performance.memory.jsHeapSizeLimit / 1048576)
                };

                this.recordMetric('memory', memoryInfo);

                // Set up periodic memory tracking
                setInterval(() => {
                    this.trackMemoryUsage();
                    this.checkMemoryLeaks();
                }, 30000); // Every 30 seconds
            }
        },

        checkMemoryLeaks() {
            const currentMemory = this.metrics.get('memory');
            if (currentMemory && currentMemory.length > 2) {
                const recent = currentMemory.slice(-3);
                const isIncreasing = recent.every((m, i) =>
                    i === 0 || m.data.usedJSHeapSize > recent[i - 1].data.usedJSHeapSize
                );

                if (isIncreasing && recent[2].data.usedJSHeapSize > recent[0].data.usedJSHeapSize * 1.5) {
                    console.warn('[PerformanceMonitor] Potential memory leak detected');
                    this.app.events.emit('memoryLeak', recent[2].data);
                }
            }
        },

        // Measure function execution time
        measure(name, fn) {
            const start = performance.now();
            const result = fn();
            const duration = performance.now() - start;

            this.recordMetric('function', {
                name,
                duration
            });

            if (duration > 16) { // More than one frame (60fps)
                console.warn(`[PerformanceMonitor] Slow function: ${name} took ${duration.toFixed(2)}ms`);
            }

            return result;
        },

        // Mark important events
        mark(name) {
            if (window.performance && window.performance.mark) {
                window.performance.mark(name);
                this.recordMetric('mark', { name, time: performance.now() });
            }
        },

        // Measure between marks
        measureBetween(startMark, endMark, name) {
            if (window.performance && window.performance.measure) {
                try {
                    window.performance.measure(name, startMark, endMark);
                    const measures = window.performance.getEntriesByName(name, 'measure');
                    if (measures.length > 0) {
                        const duration = measures[measures.length - 1].duration;
                        this.recordMetric('measure', { name, duration });
                        return duration;
                    }
                } catch (e) {
                    console.error('[PerformanceMonitor] Error measuring:', e);
                }
            }
            return 0;
        },

        recordMetric(type, data) {
            if (!this.metrics.has(type)) {
                this.metrics.set(type, []);
            }

            const metric = {
                timestamp: Date.now(),
                data
            };

            const metrics = this.metrics.get(type);
            metrics.push(metric);

            // Keep only last 100 entries per type
            if (metrics.length > 100) {
                metrics.shift();
            }
        },

        getMetrics(type) {
            return type ? this.metrics.get(type) || [] : Object.fromEntries(this.metrics);
        },

        generateReport() {
            const report = {
                timestamp: new Date().toISOString(),
                metrics: {}
            };

            // Summarize each metric type
            for (const [type, metrics] of this.metrics) {
                if (metrics.length === 0) continue;

                if (type === 'memory') {
                    const latest = metrics[metrics.length - 1].data;
                    report.metrics.memory = {
                        current: latest.usedJSHeapSize,
                        total: latest.totalJSHeapSize,
                        limit: latest.jsHeapSizeLimit,
                        usage: `${((latest.usedJSHeapSize / latest.totalJSHeapSize) * 100).toFixed(1)}%`
                    };
                } else if (type === 'function') {
                    const durations = metrics.map(m => m.data.duration);
                    report.metrics.functions = {
                        count: durations.length,
                        avg: (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(2),
                        max: Math.max(...durations).toFixed(2),
                        min: Math.min(...durations).toFixed(2)
                    };
                } else if (type === 'longTask') {
                    report.metrics.longTasks = {
                        count: metrics.length,
                        totalDuration: metrics.reduce((sum, m) => sum + m.data.duration, 0).toFixed(2)
                    };
                }
            }

            // DOM cache stats
            const domCache = this.app.getModule('dom-cache');
            if (domCache && domCache.cache) {
                report.metrics.domCache = {
                    size: domCache.cache.size,
                    elements: Array.from(domCache.cache.keys())
                };
            }

            // Cleanup stats
            const cleanup = this.app.getModule('cleanup');
            if (cleanup) {
                report.metrics.cleanup = cleanup.getStats();
            }

            return report;
        },

        // Clear all metrics
        reset() {
            this.metrics.clear();
            console.log('[PerformanceMonitor] Metrics reset');
        },

        // Clean up observers
        cleanup() {
            for (const [type, observer] of this.observers) {
                observer.disconnect();
            }
            this.observers.clear();
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('performance-monitor', performanceMonitor);
    }
})();