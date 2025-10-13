// CSP Nonce Generator
// Generates and manages Content Security Policy nonces for inline scripts
(function() {
    'use strict';

    const CSPNonceGenerator = {
        name: 'utils/csp-nonce-generator',
        nonce: null,

        /**
         * Initialize CSP nonce system
         */
        init(app) {
            console.log('[CSP] Initializing CSP nonce generator');
            this.app = app;
            
            // Generate nonce at page load
            this.nonce = this.generateNonce();
            
            // Store in meta tag for reference
            this.updateMetaTag();
            
            // Apply nonce to existing inline scripts if possible
            this.applyNonceToInlineScripts();
            
            return this;
        },

        /**
         * Generate a cryptographically secure nonce
         * @returns {string} - Base64 encoded nonce
         */
        generateNonce() {
            const array = new Uint8Array(16);
            crypto.getRandomValues(array);
            return btoa(String.fromCharCode.apply(null, array))
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=/g, '');
        },

        /**
         * Get current nonce
         * @returns {string}
         */
        getNonce() {
            return this.nonce;
        },

        /**
         * Update CSP meta tag with nonce
         */
        updateMetaTag() {
            let meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
            
            if (!meta) {
                meta = document.createElement('meta');
                meta.setAttribute('http-equiv', 'Content-Security-Policy');
                document.head.appendChild(meta);
            }

            // Build CSP with nonce
            const csp = [
                `default-src 'self'`,
                `script-src 'self' 'nonce-${this.nonce}'`, // Remove unsafe-inline, use nonce
                `style-src 'self' 'nonce-${this.nonce}'`,  // Remove unsafe-inline, use nonce
                `img-src 'self' data: blob: https:`,
                `connect-src 'self' http://localhost:* ws://localhost:* https://api.openai.com https://*.anthropic.com`,
                `font-src 'self' data:`,
                `object-src 'none'`,
                `base-uri 'self'`,
                `form-action 'self'`,
                `frame-ancestors 'none'`,
                `upgrade-insecure-requests`
            ].join('; ');

            meta.setAttribute('content', csp);
            console.log('[CSP] Updated CSP policy with nonce');
        },

        /**
         * Apply nonce attribute to inline scripts
         */
        applyNonceToInlineScripts() {
            // Find all inline scripts without src attribute
            const inlineScripts = document.querySelectorAll('script:not([src])');
            
            inlineScripts.forEach(script => {
                if (!script.hasAttribute('nonce')) {
                    script.setAttribute('nonce', this.nonce);
                }
            });

            console.log(`[CSP] Applied nonce to ${inlineScripts.length} inline scripts`);
        },

        /**
         * Create a script element with nonce
         * @param {string} src - Script source URL
         * @returns {HTMLScriptElement}
         */
        createScript(src = null) {
            const script = document.createElement('script');
            script.setAttribute('nonce', this.nonce);
            
            if (src) {
                script.src = src;
            }
            
            return script;
        },

        /**
         * Create a style element with nonce
         * @param {string} css - CSS content
         * @returns {HTMLStyleElement}
         */
        createStyle(css = '') {
            const style = document.createElement('style');
            style.setAttribute('nonce', this.nonce);
            
            if (css) {
                style.textContent = css;
            }
            
            return style;
        },

        /**
         * Safely execute inline script with nonce
         * @param {string} code - JavaScript code to execute
         */
        executeInlineScript(code) {
            const script = this.createScript();
            script.textContent = code;
            document.body.appendChild(script);
            document.body.removeChild(script); // Clean up
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/csp-nonce-generator', CSPNonceGenerator);
    }

    // Export to global scope
    window.CSPNonceGenerator = CSPNonceGenerator;

    // Auto-initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            CSPNonceGenerator.init({});
        });
    } else {
        CSPNonceGenerator.init({});
    }
})();
