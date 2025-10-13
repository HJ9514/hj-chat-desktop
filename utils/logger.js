/**
 * Structured Logging System
 * Provides level-based logging with sensitive data sanitization
 */

const fs = require('fs');
const path = require('path');

const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    CRITICAL: 4
};

class Logger {
    constructor() {
        this.level = process.env.LOG_LEVEL || 'INFO';
        this.logDir = path.join(__dirname, '../logs');
        this.logFile = path.join(this.logDir, 'app.log');

        // Ensure log directory exists
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    sanitizeData(data) {
        if (typeof data !== 'object' || data === null) return data;

        const sanitized = Array.isArray(data) ? [...data] : { ...data };
        const sensitiveKeys = ['apikey', 'token', 'password', 'secret', 'auth', 'key', 'authorization'];

        const sanitizeObj = (obj) => {
            if (typeof obj !== 'object' || obj === null) return obj;

            for (const key in obj) {
                const lowerKey = key.toLowerCase();
                if (sensitiveKeys.some(k => lowerKey.includes(k))) {
                    obj[key] = '***REDACTED***';
                } else if (typeof obj[key] === 'object') {
                    obj[key] = sanitizeObj(obj[key]);
                }
            }
            return obj;
        };

        return sanitizeObj(sanitized);
    }

    log(level, context, message, data = {}) {
        if (LOG_LEVELS[level] < LOG_LEVELS[this.level]) return;

        const logEntry = {
            timestamp: new Date().toISOString(),
            level,
            context,
            message,
            data: this.sanitizeData(data)
        };

        // Console output with colors
        const consoleMethod = level === 'ERROR' || level === 'CRITICAL' ? console.error :
                            level === 'WARN' ? console.warn : console.log;

        const dataStr = Object.keys(data).length > 0 ? JSON.stringify(logEntry.data) : '';
        consoleMethod(`[${level}][${context}] ${message}`, dataStr);

        // File output (production only)
        if (process.env.NODE_ENV === 'production') {
            try {
                fs.appendFileSync(this.logFile, JSON.stringify(logEntry) + '\n');
            } catch (error) {
                console.error('[Logger] Failed to write to log file:', error.message);
            }
        }
    }

    debug(context, message, data) { this.log('DEBUG', context, message, data); }
    info(context, message, data) { this.log('INFO', context, message, data); }
    warn(context, message, data) { this.log('WARN', context, message, data); }
    error(context, message, data) { this.log('ERROR', context, message, data); }
    critical(context, message, data) { this.log('CRITICAL', context, message, data); }
}

module.exports = new Logger();
