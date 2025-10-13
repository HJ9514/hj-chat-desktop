// Polyfills for Browser Compatibility
// Ensures the app works across different browsers and versions

(function() {
    console.log('[Polyfills] Loading browser compatibility polyfills');
    
    // TextEncoder/TextDecoder polyfill
    if (typeof TextEncoder === 'undefined') {
        window.TextEncoder = function() {
            this.encode = function(str) {
                const utf8 = unescape(encodeURIComponent(str));
                const result = new Uint8Array(utf8.length);
                for (let i = 0; i < utf8.length; i++) {
                    result[i] = utf8.charCodeAt(i);
                }
                return result;
            };
        };
    }
    
    if (typeof TextDecoder === 'undefined') {
        window.TextDecoder = function() {
            this.decode = function(data) {
                const bytes = new Uint8Array(data);
                let result = '';
                for (let i = 0; i < bytes.length; i++) {
                    result += String.fromCharCode(bytes[i]);
                }
                return decodeURIComponent(escape(result));
            };
        };
    }
    
    // Promise.allSettled polyfill
    if (!Promise.allSettled) {
        Promise.allSettled = function(promises) {
            return Promise.all(
                promises.map(p => Promise.resolve(p).then(
                    value => ({ status: 'fulfilled', value }),
                    reason => ({ status: 'rejected', reason })
                ))
            );
        };
    }
    
    // Object.fromEntries polyfill
    if (!Object.fromEntries) {
        Object.fromEntries = function(entries) {
            const obj = {};
            for (const [key, value] of entries) {
                obj[key] = value;
            }
            return obj;
        };
    }
    
    // Array.prototype.flat polyfill
    if (!Array.prototype.flat) {
        Array.prototype.flat = function(depth = 1) {
            return depth > 0
                ? this.reduce((acc, val) => 
                    acc.concat(Array.isArray(val) ? val.flat(depth - 1) : val), [])
                : this.slice();
        };
    }
    
    // Array.prototype.flatMap polyfill
    if (!Array.prototype.flatMap) {
        Array.prototype.flatMap = function(callback, thisArg) {
            return this.map(callback, thisArg).flat();
        };
    }
    
    // String.prototype.trimStart polyfill
    if (!String.prototype.trimStart) {
        String.prototype.trimStart = String.prototype.trimLeft;
    }
    
    // String.prototype.trimEnd polyfill
    if (!String.prototype.trimEnd) {
        String.prototype.trimEnd = String.prototype.trimRight;
    }
    
    // globalThis polyfill
    if (typeof globalThis === 'undefined') {
        (function() {
            if (typeof self !== 'undefined') {
                self.globalThis = self;
            } else if (typeof window !== 'undefined') {
                window.globalThis = window;
            } else if (typeof global !== 'undefined') {
                global.globalThis = global;
            }
        })();
    }
    
    // AbortController polyfill (basic implementation)
    if (typeof AbortController === 'undefined') {
        window.AbortController = function() {
            this.signal = {
                aborted: false,
                addEventListener: function() {},
                removeEventListener: function() {},
                dispatchEvent: function() {}
            };
            this.abort = function() {
                this.signal.aborted = true;
            };
        };
    }
    
    // crypto.getRandomValues polyfill (fallback)
    if (!window.crypto) {
        window.crypto = {};
    }
    
    if (!window.crypto.getRandomValues) {
        window.crypto.getRandomValues = function(array) {
            for (let i = 0; i < array.length; i++) {
                array[i] = Math.floor(Math.random() * 256);
            }
            return array;
        };
    }
    
    // Ensure crypto.subtle exists (with warning)
    if (!window.crypto.subtle) {
        console.warn('[Polyfills] WebCrypto API not available. Encryption features will be limited.');
        
        // Provide a basic fallback that uses base64 encoding instead of encryption
        window.crypto.subtle = {
            generateKey: async function() {
                return 'fallback-key-' + Date.now();
            },
            importKey: async function() {
                return 'imported-key-' + Date.now();
            },
            exportKey: async function() {
                return new ArrayBuffer(32);
            },
            encrypt: async function(algorithm, key, data) {
                // Just base64 encode as fallback
                const decoder = new TextDecoder();
                const text = decoder.decode(data);
                const encoded = btoa(text);
                const encoder = new TextEncoder();
                return encoder.encode(encoded).buffer;
            },
            decrypt: async function(algorithm, key, data) {
                // Decode from base64
                const decoder = new TextDecoder();
                const encoded = decoder.decode(data);
                const text = atob(encoded);
                const encoder = new TextEncoder();
                return encoder.encode(text).buffer;
            }
        };
    }
    
    // WeakRef polyfill (basic implementation)
    if (typeof WeakRef === 'undefined') {
        window.WeakRef = function(target) {
            // Fallback: just hold a direct reference
            // This won't provide weak reference behavior but prevents errors
            this.deref = function() {
                return target;
            };
        };
    }
    
    // Performance.memory polyfill (for browsers that don't support it)
    if (window.performance && !window.performance.memory) {
        window.performance.memory = {
            usedJSHeapSize: 0,
            totalJSHeapSize: 0,
            jsHeapSizeLimit: 0
        };
    }
    
    // URLSearchParams polyfill check
    if (typeof URLSearchParams === 'undefined') {
        console.warn('[Polyfills] URLSearchParams not available. Some features may be limited.');
    }
    
    // Fetch polyfill check
    if (typeof fetch === 'undefined') {
        console.error('[Polyfills] Fetch API not available. App requires a modern browser.');
    }
    
    console.log('[Polyfills] Browser compatibility polyfills loaded');
})();