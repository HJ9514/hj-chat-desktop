// Error Message Sanitizer
// Prevents information disclosure through error messages

(function() {
    'use strict';

    class ErrorSanitizer {
        constructor() {
            // Patterns to sanitize from error messages
            this.sensitivePatterns = [
                // API Keys
                { pattern: /sk-[a-zA-Z0-9]{20,}/g, replacement: 'sk-***' },
                { pattern: /AIza[a-zA-Z0-9_-]{35}/g, replacement: 'AIza***' },
                { pattern: /[a-f0-9]{32,}/g, replacement: '***' }, // Generic hex tokens

                // File paths
                { pattern: /C:\\Users\\[^\\]+/g, replacement: 'C:\\Users\\***' },
                { pattern: /\/Users\/[^\/]+/g, replacement: '/Users/***' },
                { pattern: /\/home\/[^\/]+/g, replacement: '/home/***' },
                { pattern: /\\\\[^\\]+\\[^\\]+/g, replacement: '\\\\***\\***' }, // UNC paths

                // IP Addresses (internal)
                { pattern: /192\.168\.\d{1,3}\.\d{1,3}/g, replacement: '192.168.***' },
                { pattern: /10\.\d{1,3}\.\d{1,3}\.\d{1,3}/g, replacement: '10.***' },
                { pattern: /172\.(1[6-9]|2[0-9]|3[0-1])\.\d{1,3}\.\d{1,3}/g, replacement: '172.***' },

                // Usernames/emails in paths or messages
                { pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, replacement: '***@***' },

                // Session tokens
                { pattern: /Bearer\s+[a-zA-Z0-9_.-]+/g, replacement: 'Bearer ***' },
                { pattern: /token[=:]\s*[a-zA-Z0-9_.-]+/gi, replacement: 'token=***' },

                // Stack trace file paths
                { pattern: /at\s+[^(]+\(([^:]+):(\d+):(\d+)\)/g, replacement: 'at ***($2:$3)' },

                // Database connection strings
                { pattern: /mongodb:\/\/[^@]+@[^\s]+/g, replacement: 'mongodb://***@***' },
                { pattern: /postgres:\/\/[^@]+@[^\s]+/g, replacement: 'postgres://***@***' },

                // Absolute file paths in general
                { pattern: /([a-zA-Z]:|\/)[^\s:,'"]+\.(js|ts|json|env)/gi, replacement: '***.$1' }
            ];

            // User-friendly error mappings
            this.errorMappings = {
                'ECONNREFUSED': 'Service is not available. Please check if it\'s running.',
                'ETIMEDOUT': 'Request timed out. Please try again.',
                'ENOTFOUND': 'Service could not be reached. Check your connection.',
                'EADDRINUSE': 'Service port is already in use.',
                'EACCES': 'Permission denied.',
                'ENOENT': 'Required file or resource not found.',
                'EPERM': 'Operation not permitted.',
                'MODULE_NOT_FOUND': 'Required module is missing.',
                'ERR_INVALID_ARG_TYPE': 'Invalid argument provided.',
                'ERR_OUT_OF_RANGE': 'Value is out of acceptable range.'
            };
        }

        // Sanitize error object
        sanitizeError(error, options = {}) {
            if (!error) return null;

            // Convert to Error object if it's a string
            if (typeof error === 'string') {
                error = new Error(error);
            }

            // Create sanitized error object
            const sanitized = {
                message: this.sanitizeMessage(error.message || 'An error occurred'),
                type: error.name || 'Error',
                code: error.code || 'UNKNOWN'
            };

            // Add user-friendly message if available
            if (error.code && this.errorMappings[error.code]) {
                sanitized.friendlyMessage = this.errorMappings[error.code];
            }

            // In development, include more details
            if (options.isDevelopment) {
                sanitized.originalMessage = error.message;
                if (error.stack) {
                    sanitized.stack = this.sanitizeStackTrace(error.stack);
                }
            }

            return sanitized;
        }

        // Sanitize error message
        sanitizeMessage(message) {
            if (!message || typeof message !== 'string') {
                return 'An error occurred';
            }

            let sanitized = message;

            // Apply all sanitization patterns
            for (const { pattern, replacement } of this.sensitivePatterns) {
                sanitized = sanitized.replace(pattern, replacement);
            }

            // Remove any remaining long hex strings that might be tokens
            sanitized = sanitized.replace(/\b[a-f0-9]{40,}\b/gi, '***');

            // Truncate extremely long messages
            if (sanitized.length > 500) {
                sanitized = sanitized.substring(0, 497) + '...';
            }

            return sanitized;
        }

        // Sanitize stack trace
        sanitizeStackTrace(stack) {
            if (!stack || typeof stack !== 'string') {
                return '';
            }

            let sanitized = stack;

            // Sanitize file paths in stack trace
            for (const { pattern, replacement } of this.sensitivePatterns) {
                sanitized = sanitized.replace(pattern, replacement);
            }

            // Limit stack trace depth
            const lines = sanitized.split('\n');
            if (lines.length > 10) {
                sanitized = lines.slice(0, 10).join('\n') + '\n... (truncated)';
            }

            return sanitized;
        }

        // Get user-friendly error message
        getUserFriendlyMessage(error) {
            if (!error) return 'An unknown error occurred';

            // Check if we have a mapping for this error code
            if (error.code && this.errorMappings[error.code]) {
                return this.errorMappings[error.code];
            }

            // Otherwise, use sanitized message
            return this.sanitizeMessage(error.message || 'An error occurred');
        }

        // Log error safely
        logError(error, context = '', isDevelopment = false) {
            const sanitized = this.sanitizeError(error, { isDevelopment });

            const logData = {
                context,
                type: sanitized.type,
                code: sanitized.code,
                message: sanitized.message,
                timestamp: new Date().toISOString()
            };

            if (isDevelopment && sanitized.stack) {
                logData.stack = sanitized.stack;
            }

            // Always use console.error for errors (critical level)
            console.error('[Error]', JSON.stringify(logData, null, 2));

            return logData;
        }

        // Format error for display to user
        formatForUser(error) {
            const sanitized = this.sanitizeError(error);

            return {
                title: this.getErrorTitle(sanitized.type),
                message: sanitized.friendlyMessage || sanitized.message,
                actions: this.getSuggestedActions(sanitized.code)
            };
        }

        // Get error title based on type
        getErrorTitle(type) {
            const titles = {
                'TypeError': 'Invalid Operation',
                'ReferenceError': 'Reference Error',
                'SyntaxError': 'Syntax Error',
                'NetworkError': 'Network Error',
                'TimeoutError': 'Request Timeout',
                'ValidationError': 'Validation Error',
                'AuthenticationError': 'Authentication Failed',
                'PermissionError': 'Permission Denied'
            };

            return titles[type] || 'Error';
        }

        // Get suggested actions based on error code
        getSuggestedActions(code) {
            const actions = {
                'ECONNREFUSED': ['Check if the service is running', 'Verify the port number'],
                'ETIMEDOUT': ['Check your internet connection', 'Try again in a moment'],
                'ENOTFOUND': ['Check your internet connection', 'Verify the service URL'],
                'EADDRINUSE': ['Stop the conflicting service', 'Use a different port'],
                'EACCES': ['Check file permissions', 'Run with appropriate privileges'],
                'ENOENT': ['Verify the file path', 'Ensure the resource exists']
            };

            return actions[code] || ['Try again', 'Contact support if the problem persists'];
        }
    }

    // Create singleton instance
    const errorSanitizer = new ErrorSanitizer();

    // Export as module
    const ErrorSanitizerModule = {
        name: 'utils/error-sanitizer',

        init(app) {
            console.log('[Error Sanitizer] Initializing error sanitization');
            this.app = app;
            this.isDevelopment = process.env.NODE_ENV === 'development';
            return this;
        },

        sanitizeError(error) {
            return errorSanitizer.sanitizeError(error, {
                isDevelopment: this.isDevelopment
            });
        },

        sanitizeMessage(message) {
            return errorSanitizer.sanitizeMessage(message);
        },

        getUserFriendlyMessage(error) {
            return errorSanitizer.getUserFriendlyMessage(error);
        },

        logError(error, context) {
            return errorSanitizer.logError(error, context, this.isDevelopment);
        },

        formatForUser(error) {
            return errorSanitizer.formatForUser(error);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/error-sanitizer', ErrorSanitizerModule);
    }

    // Export for direct use
    window.ErrorSanitizer = errorSanitizer;
})();
