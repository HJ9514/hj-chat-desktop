// CSRF Protection Module
// Implements Cross-Site Request Forgery protection
(function() {
    'use strict';

    const CSRFProtection = {
        name: 'utils/csrf-protection',
        token: null,
        tokenExpiry: null,
        TOKEN_LIFETIME: 60 * 60 * 1000, // 1 hour

        /**
         * Initialize CSRF protection
         */
        init(app) {
            console.log('[CSRF] Initializing CSRF protection');
            this.app = app;
            
            // Generate initial token
            this.rotateToken();
            
            // Set up automatic token rotation
            this.startTokenRotation();
            
            // Add token to all forms
            this.protectForms();
            
            // Intercept fetch requests to add token
            this.interceptFetch();
            
            return this;
        },

        /**
         * Generate a new CSRF token
         */
        generateToken() {
            const array = new Uint8Array(32);
            crypto.getRandomValues(array);
            const token = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
            
            // Store with timestamp
            const data = {
                token,
                created: Date.now(),
                expires: Date.now() + this.TOKEN_LIFETIME
            };
            
            sessionStorage.setItem('csrf_token', JSON.stringify(data));
            
            return token;
        },

        /**
         * Rotate CSRF token
         */
        rotateToken() {
            this.token = this.generateToken();
            this.tokenExpiry = Date.now() + this.TOKEN_LIFETIME;
            console.log('[CSRF] Token rotated');
        },

        /**
         * Get current CSRF token
         */
        getToken() {
            // Check if token is expired
            if (Date.now() > this.tokenExpiry) {
                this.rotateToken();
            }
            return this.token;
        },

        /**
         * Validate CSRF token
         */
        validateToken(token) {
            if (!token) {
                return false;
            }

            // Check if token matches and is not expired
            if (token !== this.token) {
                console.warn('[CSRF] Invalid token');
                return false;
            }

            if (Date.now() > this.tokenExpiry) {
                console.warn('[CSRF] Token expired');
                return false;
            }

            return true;
        },

        /**
         * Start automatic token rotation
         */
        startTokenRotation() {
            // Rotate token every 30 minutes
            setInterval(() => {
                this.rotateToken();
                this.updateFormsToken();
            }, 30 * 60 * 1000);
        },

        /**
         * Add CSRF protection to all forms
         */
        protectForms() {
            const forms = document.querySelectorAll('form');
            
            forms.forEach(form => {
                this.addTokenToForm(form);
            });

            // Watch for dynamically added forms
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    mutation.addedNodes.forEach((node) => {
                        if (node.tagName === 'FORM') {
                            this.addTokenToForm(node);
                        }
                        if (node.querySelectorAll) {
                            const forms = node.querySelectorAll('form');
                            forms.forEach(form => this.addTokenToForm(form));
                        }
                    });
                });
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        },

        /**
         * Add CSRF token to a form
         */
        addTokenToForm(form) {
            // Check if form already has token
            let tokenInput = form.querySelector('input[name="csrf_token"]');
            
            if (!tokenInput) {
                tokenInput = document.createElement('input');
                tokenInput.type = 'hidden';
                tokenInput.name = 'csrf_token';
                form.appendChild(tokenInput);
            }

            tokenInput.value = this.getToken();
        },

        /**
         * Update token in all forms
         */
        updateFormsToken() {
            const tokenInputs = document.querySelectorAll('input[name="csrf_token"]');
            const newToken = this.getToken();
            
            tokenInputs.forEach(input => {
                input.value = newToken;
            });

            console.log(`[CSRF] Updated token in ${tokenInputs.length} forms`);
        },

        /**
         * Intercept fetch requests to add CSRF token
         */
        interceptFetch() {
            const originalFetch = window.fetch;
            const self = this;

            window.fetch = function(url, options = {}) {
                // Only add token to same-origin requests
                const isRelative = !url.startsWith('http://') && !url.startsWith('https://');
                const isSameOrigin = isRelative || url.startsWith(window.location.origin);

                if (isSameOrigin) {
                    // Add CSRF token to headers
                    options.headers = options.headers || {};
                    
                    if (options.headers instanceof Headers) {
                        options.headers.set('X-CSRF-Token', self.getToken());
                    } else {
                        options.headers['X-CSRF-Token'] = self.getToken();
                    }

                    // For POST/PUT/DELETE, also add SameSite cookie protection
                    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(options.method?.toUpperCase())) {
                        options.credentials = options.credentials || 'same-origin';
                    }
                }

                return originalFetch.call(this, url, options);
            };

            console.log('[CSRF] Fetch interceptor installed');
        },

        /**
         * Create a protected fetch wrapper
         */
        async protectedFetch(url, options = {}) {
            options.headers = options.headers || {};
            options.headers['X-CSRF-Token'] = this.getToken();
            options.credentials = 'same-origin';

            try {
                const response = await fetch(url, options);
                
                // Check for CSRF error
                if (response.status === 403) {
                    const data = await response.json().catch(() => ({}));
                    if (data.error === 'CSRF token invalid') {
                        console.error('[CSRF] Token validation failed on server');
                        // Rotate token and retry once
                        this.rotateToken();
                        options.headers['X-CSRF-Token'] = this.getToken();
                        return fetch(url, options);
                    }
                }

                return response;
            } catch (error) {
                console.error('[CSRF] Protected fetch error:', error);
                throw error;
            }
        },

        /**
         * Add CSRF meta tag for external scripts
         */
        addMetaTag() {
            let meta = document.querySelector('meta[name="csrf-token"]');
            
            if (!meta) {
                meta = document.createElement('meta');
                meta.name = 'csrf-token';
                document.head.appendChild(meta);
            }

            meta.content = this.getToken();
        },

        /**
         * Get token from meta tag
         */
        getTokenFromMeta() {
            const meta = document.querySelector('meta[name="csrf-token"]');
            return meta ? meta.content : null;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/csrf-protection', CSRFProtection);
    }

    // Export to global scope
    window.CSRFProtection = CSRFProtection;

    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            CSRFProtection.init({});
        });
    } else {
        CSRFProtection.init({});
    }
})();
