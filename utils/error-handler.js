/**
 * Centralized Error Handler
 * Provides consistent error handling across the application
 */

const logger = require('./logger');
const fs = require('fs');
const path = require('path');

class ErrorHandler {
    static init(app) {
        this.app = app;
        this.notifications = null;

        // Try to get notifications module when available
        if (app && app.getModule) {
            try {
                this.notifications = app.getModule('ui/notifications');
            } catch (e) {
                // Notifications not available yet
            }
        }
    }

    static handle(context, error, options = {}) {
        const timestamp = new Date().toISOString();
        const errorLog = {
            timestamp,
            context,
            message: error.message,
            stack: error.stack,
            ...options.metadata
        };

        // Log using structured logger
        if (options.critical) {
            logger.critical(context, error.message, errorLog);
        } else {
            logger.error(context, error.message, errorLog);
        }

        // Show user notification if requested
        if (options.notify) {
            const userMessage = options.userMessage || `Error in ${context}: ${error.message}`;

            if (this.notifications) {
                this.notifications.showError(userMessage);
            } else {
                // Fallback to console if notifications not available
                console.error(`[User Error] ${userMessage}`);
            }
        }

        // Report critical errors
        if (options.critical) {
            this.reportCritical(errorLog);
        }

        // Log to file in production
        if (process.env.NODE_ENV === 'production') {
            this.logToFile(errorLog);
        }

        return errorLog;
    }

    static reportCritical(errorLog) {
        // Implement telemetry/error reporting here if needed
        console.error('[CRITICAL ERROR]', errorLog);

        // Could add external error reporting service here
        // Example: Sentry, LogRocket, etc.
    }

    static logToFile(errorLog) {
        try {
            const logDir = path.join(__dirname, '../logs');
            if (!fs.existsSync(logDir)) {
                fs.mkdirSync(logDir, { recursive: true });
            }

            const errorFile = path.join(logDir, 'errors.log');
            fs.appendFileSync(errorFile, JSON.stringify(errorLog) + '\n');
        } catch (e) {
            console.error('[ErrorHandler] Failed to write error log:', e.message);
        }
    }

    /**
     * Wrap async functions with automatic error handling
     */
    static async wrap(context, fn, options = {}) {
        try {
            return await fn();
        } catch (error) {
            this.handle(context, error, options);
            if (options.rethrow) {
                throw error;
            }
            return null;
        }
    }
}

module.exports = ErrorHandler;
