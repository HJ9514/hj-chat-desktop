/**
 * Security Event Logging System
 *
 * Comprehensive logging for security events, authentication attempts,
 * suspicious activity, and audit trails.
 */

(function() {
    'use strict';

    const SecurityLogger = {
        name: 'utils/security-logger',

        // Event severity levels
        SEVERITY: {
            INFO: 'INFO',
            WARNING: 'WARNING',
            ERROR: 'ERROR',
            CRITICAL: 'CRITICAL'
        },

        // Event categories
        CATEGORY: {
            AUTH: 'authentication',
            ACCESS: 'access_control',
            INPUT: 'input_validation',
            XSS: 'xss_prevention',
            INJECTION: 'injection_prevention',
            RATE_LIMIT: 'rate_limiting',
            ENCRYPTION: 'encryption',
            PROCESS: 'process_security',
            NETWORK: 'network_security',
            DATA: 'data_security'
        },

        // Maximum log entries to keep in memory
        MAX_LOG_ENTRIES: 1000,

        // Log retention in milliseconds (7 days)
        LOG_RETENTION: 7 * 24 * 60 * 60 * 1000,

        // Storage key
        STORAGE_KEY: 'hj_chat_security_logs',

        // In-memory log buffer
        logBuffer: [],

        // Alert thresholds
        alertThresholds: {
            failedAuthAttempts: 5,
            rateLimitViolations: 10,
            xssAttempts: 3,
            injectionAttempts: 3
        },

        // Alert callbacks
        alertCallbacks: [],

        init(app) {
            console.log('[SecurityLogger] Initializing security event logging');
            this.app = app;
            this.loadLogs();
            this.startCleanupInterval();
            this.monitorSecurityEvents();
            return this;
        },

        /**
         * Log a security event
         */
        log(category, severity, message, details = {}) {
            const timestamp = Date.now();
            const event = {
                id: this.generateEventId(),
                timestamp,
                category,
                severity,
                message,
                details: this.sanitizeDetails(details),
                userAgent: navigator.userAgent,
                url: window.location.href
            };

            // Add to buffer
            this.logBuffer.push(event);

            // Trim buffer if needed
            if (this.logBuffer.length > this.MAX_LOG_ENTRIES) {
                this.logBuffer = this.logBuffer.slice(-this.MAX_LOG_ENTRIES);
            }

            // Persist to storage
            this.persistLogs();

            // Console output based on severity
            this.consoleOutput(event);

            // Check for alerts
            this.checkAlerts(event);

            return event.id;
        },

        /**
         * Log authentication event
         */
        logAuth(action, success, details = {}) {
            const severity = success ? this.SEVERITY.INFO : this.SEVERITY.WARNING;
            const message = `Authentication ${action}: ${success ? 'Success' : 'Failed'}`;

            this.log(this.CATEGORY.AUTH, severity, message, {
                action,
                success,
                ...details
            });

            // Track failed attempts
            if (!success) {
                this.trackFailedAttempt('auth', details.identifier || 'unknown');
            }
        },

        /**
         * Log access control event
         */
        logAccess(resource, granted, details = {}) {
            const severity = granted ? this.SEVERITY.INFO : this.SEVERITY.WARNING;
            const message = `Access to ${resource}: ${granted ? 'Granted' : 'Denied'}`;

            this.log(this.CATEGORY.ACCESS, severity, message, {
                resource,
                granted,
                ...details
            });
        },

        /**
         * Log input validation failure
         */
        logInputValidation(input, reason, details = {}) {
            this.log(this.CATEGORY.INPUT, this.SEVERITY.WARNING,
                `Input validation failed: ${reason}`, {
                inputPreview: this.truncateInput(input),
                reason,
                ...details
            });
        },

        /**
         * Log XSS attempt
         */
        logXSSAttempt(input, location, details = {}) {
            this.log(this.CATEGORY.XSS, this.SEVERITY.ERROR,
                `XSS attempt detected at ${location}`, {
                inputPreview: this.truncateInput(input),
                location,
                ...details
            });

            this.trackFailedAttempt('xss', location);
        },

        /**
         * Log injection attempt
         */
        logInjectionAttempt(type, input, details = {}) {
            this.log(this.CATEGORY.INJECTION, this.SEVERITY.ERROR,
                `${type} injection attempt detected`, {
                type,
                inputPreview: this.truncateInput(input),
                ...details
            });

            this.trackFailedAttempt('injection', type);
        },

        /**
         * Log rate limit violation
         */
        logRateLimit(identifier, limit, details = {}) {
            this.log(this.CATEGORY.RATE_LIMIT, this.SEVERITY.WARNING,
                `Rate limit exceeded for ${identifier}`, {
                identifier,
                limit,
                ...details
            });

            this.trackFailedAttempt('rateLimit', identifier);
        },

        /**
         * Log encryption event
         */
        logEncryption(action, details = {}) {
            this.log(this.CATEGORY.ENCRYPTION, this.SEVERITY.INFO,
                `Encryption ${action}`, details);
        },

        /**
         * Log process security event
         */
        logProcess(action, details = {}) {
            this.log(this.CATEGORY.PROCESS, this.SEVERITY.INFO,
                `Process security: ${action}`, details);
        },

        /**
         * Log network security event
         */
        logNetwork(event, details = {}) {
            this.log(this.CATEGORY.NETWORK, this.SEVERITY.INFO,
                `Network: ${event}`, details);
        },

        /**
         * Get all logs
         */
        getLogs(filter = {}) {
            let logs = [...this.logBuffer];

            // Filter by category
            if (filter.category) {
                logs = logs.filter(log => log.category === filter.category);
            }

            // Filter by severity
            if (filter.severity) {
                logs = logs.filter(log => log.severity === filter.severity);
            }

            // Filter by time range
            if (filter.startTime) {
                logs = logs.filter(log => log.timestamp >= filter.startTime);
            }
            if (filter.endTime) {
                logs = logs.filter(log => log.timestamp <= filter.endTime);
            }

            // Sort by timestamp (newest first)
            logs.sort((a, b) => b.timestamp - a.timestamp);

            return logs;
        },

        /**
         * Get security statistics
         */
        getStats() {
            const now = Date.now();
            const last24h = now - (24 * 60 * 60 * 1000);
            const recentLogs = this.logBuffer.filter(log => log.timestamp >= last24h);

            return {
                total: this.logBuffer.length,
                last24h: recentLogs.length,
                bySeverity: {
                    info: recentLogs.filter(l => l.severity === this.SEVERITY.INFO).length,
                    warning: recentLogs.filter(l => l.severity === this.SEVERITY.WARNING).length,
                    error: recentLogs.filter(l => l.severity === this.SEVERITY.ERROR).length,
                    critical: recentLogs.filter(l => l.severity === this.SEVERITY.CRITICAL).length
                },
                byCategory: Object.values(this.CATEGORY).reduce((acc, cat) => {
                    acc[cat] = recentLogs.filter(l => l.category === cat).length;
                    return acc;
                }, {}),
                oldestLog: this.logBuffer[0]?.timestamp,
                newestLog: this.logBuffer[this.logBuffer.length - 1]?.timestamp
            };
        },

        /**
         * Export logs
         */
        exportLogs(format = 'json') {
            const logs = this.getLogs();

            if (format === 'json') {
                return JSON.stringify(logs, null, 2);
            } else if (format === 'csv') {
                return this.logsToCSV(logs);
            }

            return logs;
        },

        /**
         * Clear old logs
         */
        clearOldLogs() {
            const cutoff = Date.now() - this.LOG_RETENTION;
            const before = this.logBuffer.length;
            this.logBuffer = this.logBuffer.filter(log => log.timestamp >= cutoff);
            const after = this.logBuffer.length;

            if (before !== after) {
                console.log(`[SecurityLogger] Cleaned ${before - after} old log entries`);
                this.persistLogs();
            }
        },

        /**
         * Register alert callback
         */
        onAlert(callback) {
            if (typeof callback === 'function') {
                this.alertCallbacks.push(callback);
            }
        },

        /**
         * Display security dashboard
         */
        showDashboard() {
            const stats = this.getStats();
            const recentLogs = this.getLogs().slice(0, 20);

            console.group('🔒 Security Dashboard');
            console.log('Total Events:', stats.total);
            console.log('Last 24 Hours:', stats.last24h);
            console.log('By Severity:', stats.bySeverity);
            console.log('By Category:', stats.byCategory);
            console.log('\nRecent Events:');
            console.table(recentLogs.map(log => ({
                Time: new Date(log.timestamp).toLocaleString(),
                Category: log.category,
                Severity: log.severity,
                Message: log.message.substring(0, 50)
            })));
            console.groupEnd();
        },

        // ===== Private Methods =====

        generateEventId() {
            return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        },

        sanitizeDetails(details) {
            // Remove sensitive information from logged details
            const sanitized = { ...details };
            const sensitiveKeys = ['password', 'token', 'apiKey', 'secret', 'key'];

            Object.keys(sanitized).forEach(key => {
                if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
                    sanitized[key] = '[REDACTED]';
                }
            });

            return sanitized;
        },

        truncateInput(input, maxLength = 100) {
            const str = String(input);
            return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
        },

        consoleOutput(event) {
            const prefix = `[Security:${event.category}]`;
            const msg = `${prefix} ${event.message}`;

            switch (event.severity) {
                case this.SEVERITY.INFO:
                    console.log(msg, event.details);
                    break;
                case this.SEVERITY.WARNING:
                    console.warn(msg, event.details);
                    break;
                case this.SEVERITY.ERROR:
                case this.SEVERITY.CRITICAL:
                    console.error(msg, event.details);
                    break;
            }
        },

        trackFailedAttempt(type, identifier) {
            const key = `${type}:${identifier}`;
            const attempts = this.failedAttempts || {};

            if (!attempts[key]) {
                attempts[key] = { count: 0, firstAttempt: Date.now() };
            }

            attempts[key].count++;
            attempts[key].lastAttempt = Date.now();

            this.failedAttempts = attempts;

            // Check if threshold exceeded
            const threshold = this.alertThresholds[type + 'Attempts'] || 5;
            if (attempts[key].count >= threshold) {
                this.triggerAlert(type, identifier, attempts[key]);
            }
        },

        checkAlerts(event) {
            // Critical severity always triggers alert
            if (event.severity === this.SEVERITY.CRITICAL) {
                this.triggerAlert('critical', event.category, event);
            }
        },

        triggerAlert(type, identifier, data) {
            const alert = {
                type,
                identifier,
                timestamp: Date.now(),
                data
            };

            console.error('🚨 SECURITY ALERT:', alert);

            // Call registered callbacks
            this.alertCallbacks.forEach(callback => {
                try {
                    callback(alert);
                } catch (error) {
                    console.error('[SecurityLogger] Alert callback error:', error);
                }
            });
        },

        loadLogs() {
            try {
                const stored = localStorage.getItem(this.STORAGE_KEY);
                if (stored) {
                    this.logBuffer = JSON.parse(stored);
                    console.log(`[SecurityLogger] Loaded ${this.logBuffer.length} log entries`);
                }
            } catch (error) {
                console.error('[SecurityLogger] Failed to load logs:', error);
                this.logBuffer = [];
            }
        },

        persistLogs() {
            try {
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.logBuffer));
            } catch (error) {
                console.error('[SecurityLogger] Failed to persist logs:', error);
            }
        },

        startCleanupInterval() {
            // Clean up old logs every hour
            setInterval(() => {
                this.clearOldLogs();
            }, 60 * 60 * 1000);
        },

        monitorSecurityEvents() {
            // Monitor for suspicious patterns
            window.addEventListener('error', (event) => {
                if (event.error?.stack?.includes('eval') ||
                    event.error?.stack?.includes('Function')) {
                    this.log(this.CATEGORY.XSS, this.SEVERITY.ERROR,
                        'Suspicious error with eval/Function', {
                        message: event.message,
                        filename: event.filename
                    });
                }
            });
        },

        logsToCSV(logs) {
            const headers = ['Timestamp', 'Category', 'Severity', 'Message', 'Details'];
            const rows = logs.map(log => [
                new Date(log.timestamp).toISOString(),
                log.category,
                log.severity,
                log.message,
                JSON.stringify(log.details)
            ]);

            return [headers, ...rows]
                .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                .join('\n');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/security-logger', SecurityLogger);
    }

    // Export globally
    window.SecurityLogger = SecurityLogger;

    // Auto-initialize if app exists
    if (window.OllamaApp) {
        setTimeout(() => SecurityLogger.init(window.OllamaApp), 0);
    }
})();
