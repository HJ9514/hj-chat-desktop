/**
 * CSP Nonce Generator
 *
 * Generates cryptographically secure nonces for Content Security Policy
 * Allows for more restrictive CSP while still supporting inline scripts/styles
 */

(function() {
    'use strict';

    const CSPNonce = {
        name: 'utils/csp-nonce',

        currentNonce: null,
        nonceCache: new Map(),

        init(app) {
            console.log('[CSPNonce] Initializing CSP nonce system');
            this.app = app;
            this.generateNonce();
            this.updateCSP();
            return this;
        },

        /**
         * Generate a cryptographically secure nonce
         */
        generateNonce() {
            const array = new Uint8Array(16);
            crypto.getRandomValues(array);
            this.currentNonce = btoa(String.fromCharCode(...array));
            console.log('[CSPNonce] New nonce generated');
            return this.currentNonce;
        },

        /**
         * Get current nonce
         */
        getNonce() {
            if (!this.currentNonce) {
                this.generateNonce();
            }
            return this.currentNonce;
        },

        /**
         * Update CSP meta tag with current nonce
         */
        updateCSP() {
            const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');

            if (cspMeta) {
                const nonce = this.getNonce();
                let csp = cspMeta.getAttribute('content');

                // Replace 'unsafe-inline' with nonce-based permissions
                csp = csp.replace(/'unsafe-inline'/g, `'nonce-${nonce}'`);

                // Update CSP
                cspMeta.setAttribute('content', csp);
                console.log('[CSPNonce] CSP updated with nonce');
            }
        },

        /**
         * Create a script element with nonce
         */
        createScript(content, type = 'text/javascript') {
            const script = document.createElement('script');
            script.type = type;
            script.nonce = this.getNonce();

            if (content) {
                script.textContent = content;
            }

            return script;
        },

        /**
         * Create a style element with nonce
         */
        createStyle(content) {
            const style = document.createElement('style');
            style.nonce = this.getNonce();

            if (content) {
                style.textContent = content;
            }

            return style;
        },

        /**
         * Execute inline script securely with nonce
         */
        executeInlineScript(code) {
            const script = this.createScript(code);
            document.head.appendChild(script);

            // Remove after execution to clean up DOM
            setTimeout(() => script.remove(), 0);
        },

        /**
         * Add inline style securely with nonce
         */
        addInlineStyle(css) {
            const style = this.createStyle(css);
            document.head.appendChild(style);
            return style;
        },

        /**
         * Rotate nonce (call this on page navigation)
         */
        rotateNonce() {
            this.generateNonce();
            this.updateCSP();
            console.log('[CSPNonce] Nonce rotated');
        },

        /**
         * Validate if a nonce is current
         */
        validateNonce(nonce) {
            return nonce === this.currentNonce;
        },

        /**
         * Get CSP violation report
         */
        setupViolationReporting() {
            document.addEventListener('securitypolicyviolation', (event) => {
                console.error('[CSPNonce] CSP Violation:', {
                    directive: event.violatedDirective,
                    blockedURI: event.blockedURI,
                    effectiveDirective: event.effectiveDirective,
                    sample: event.sample
                });

                // Log to security logger if available
                if (window.SecurityLogger) {
                    window.SecurityLogger.log(
                        window.SecurityLogger.CATEGORY.XSS,
                        window.SecurityLogger.SEVERITY.WARNING,
                        'CSP Violation detected',
                        {
                            directive: event.violatedDirective,
                            blockedURI: event.blockedURI,
                            effectiveDirective: event.effectiveDirective
                        }
                    );
                }
            });

            console.log('[CSPNonce] CSP violation reporting enabled');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/csp-nonce', CSPNonce);
    }

    // Export globally
    window.CSPNonce = CSPNonce;

    // Auto-initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            CSPNonce.init();
            CSPNonce.setupViolationReporting();
        });
    } else {
        CSPNonce.init();
        CSPNonce.setupViolationReporting();
    }
})();
