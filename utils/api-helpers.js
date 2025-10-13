// API Helper Utilities
// Provides timeout, retry, and validation for API calls

(function() {
    const apiHelpers = {
        name: 'utils/api-helpers',
        
        init(app) {
            console.log('[APIHelpers] Initializing API helper utilities');
            this.app = app;
            this.security = app.getModule('utils/security');
            return this;
        },
        
        // Fetch with timeout wrapper
        async fetchWithTimeout(url, options = {}, timeout = 30000) {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), timeout);
            
            try {
                const response = await fetch(url, {
                    ...options,
                    signal: controller.signal
                });
                clearTimeout(id);
                return response;
            } catch (error) {
                clearTimeout(id);
                if (error.name === 'AbortError') {
                    throw new Error(`Request timeout after ${timeout}ms`);
                }
                throw error;
            }
        },
        
        // Fetch with retry logic
        async fetchWithRetry(url, options = {}, retries = 3, delay = 1000) {
            for (let i = 0; i < retries; i++) {
                try {
                    const response = await this.fetchWithTimeout(url, options);
                    if (response.ok) {
                        return response;
                    }
                    
                    // Handle specific status codes
                    if (response.status === 429) {
                        // Rate limited - wait longer
                        const retryAfter = response.headers.get('Retry-After');
                        const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : delay * Math.pow(2, i);
                        await this.wait(waitTime);
                        continue;
                    }
                    
                    if (response.status >= 500) {
                        // Server error - retry with backoff
                        await this.wait(delay * Math.pow(2, i));
                        continue;
                    }
                    
                    // Client error - don't retry
                    return response;
                    
                } catch (error) {
                    if (i === retries - 1) {
                        throw error;
                    }
                    await this.wait(delay * Math.pow(2, i));
                }
            }
            throw new Error(`Failed after ${retries} retries`);
        },
        
        // Validate API response
        validateResponse(data, schema) {
            if (!data || typeof data !== 'object') {
                throw new Error('Invalid response format');
            }
            
            // Basic schema validation
            if (schema) {
                for (const key in schema) {
                    if (schema[key].required && !data.hasOwnProperty(key)) {
                        throw new Error(`Missing required field: ${key}`);
                    }
                    
                    if (data[key] !== undefined) {
                        const expectedType = schema[key].type;
                        const actualType = Array.isArray(data[key]) ? 'array' : typeof data[key];
                        
                        if (expectedType && actualType !== expectedType) {
                            throw new Error(`Invalid type for ${key}: expected ${expectedType}, got ${actualType}`);
                        }
                        
                        // Validate string length
                        if (expectedType === 'string' && schema[key].maxLength) {
                            if (data[key].length > schema[key].maxLength) {
                                data[key] = data[key].substring(0, schema[key].maxLength);
                            }
                        }
                        
                        // Sanitize strings
                        if (expectedType === 'string' && schema[key].sanitize) {
                            if (this.security) {
                                data[key] = this.security.sanitizeHTML(data[key]);
                            }
                        }
                    }
                }
            }
            
            return data;
        },
        
        // Build URL with query parameters
        buildUrl(baseUrl, params = {}) {
            const url = new URL(baseUrl);
            
            // Validate and add query parameters
            for (const [key, value] of Object.entries(params)) {
                if (value !== undefined && value !== null) {
                    // Sanitize parameter values
                    const safeValue = String(value).substring(0, 1000);
                    url.searchParams.append(key, safeValue);
                }
            }
            
            // Enforce HTTPS in production
            if (window.location.hostname !== 'localhost' && 
                window.location.hostname !== '127.0.0.1' &&
                url.protocol === 'http:') {
                url.protocol = 'https:';
            }
            
            return url.toString();
        },
        
        // Get proper API base URL
        getApiBaseUrl() {
            // Check for environment-specific URL
            const envUrl = this.app?.config?.api?.baseUrl;
            if (envUrl) {
                return this.normalizeUrl(envUrl);
            }
            
            // Default based on current environment
            if (window.location.hostname === 'localhost' || 
                window.location.hostname === '127.0.0.1') {
                return 'http://localhost:11434';
            }
            
            // Production - use same protocol and host
            return `${window.location.protocol}//${window.location.hostname}:11434`;
        },
        
        // Normalize URL to handle different formats
        normalizeUrl(url) {
            if (!url) return null;
            
            // Add protocol if missing
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                if (window.location.hostname === 'localhost' || 
                    window.location.hostname === '127.0.0.1') {
                    url = 'http://' + url;
                } else {
                    url = 'https://' + url;
                }
            }
            
            // Remove trailing slash
            return url.replace(/\/$/, '');
        },
        
        // Helper to wait
        wait(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        },
        
        // Check if API is reachable
        async checkApiHealth(baseUrl) {
            try {
                const response = await this.fetchWithTimeout(
                    `${baseUrl}/api/tags`,
                    { method: 'GET' },
                    5000
                );
                return response.ok;
            } catch {
                return false;
            }
        },
        
        // Get CORS headers for API requests
        getCorsHeaders() {
            return {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            };
        },
        
        // Log API calls for audit trail
        logApiCall(method, url, status, error = null) {
            const logEntry = {
                timestamp: new Date().toISOString(),
                method,
                url: this.sanitizeUrlForLogging(url),
                status,
                error: error ? error.message : null
            };
            
            // Store in session storage for debugging
            try {
                const logs = JSON.parse(sessionStorage.getItem('api_logs') || '[]');
                logs.push(logEntry);
                
                // Keep only last 100 entries
                if (logs.length > 100) {
                    logs.shift();
                }
                
                sessionStorage.setItem('api_logs', JSON.stringify(logs));
            } catch {
                // Ignore storage errors
            }
            
            console.log('[API]', logEntry);
        },
        
        // Sanitize URL for logging (remove sensitive data)
        sanitizeUrlForLogging(url) {
            try {
                const urlObj = new URL(url);
                // Remove sensitive query parameters
                const sensitiveParams = ['token', 'key', 'secret', 'password', 'auth'];
                sensitiveParams.forEach(param => {
                    if (urlObj.searchParams.has(param)) {
                        urlObj.searchParams.set(param, '[REDACTED]');
                    }
                });
                return urlObj.toString();
            } catch {
                return '[Invalid URL]';
            }
        }
    };
    
    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/api-helpers', apiHelpers);
    }
})();