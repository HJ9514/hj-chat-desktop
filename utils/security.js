// Security Utilities Module
// Handles sanitization, validation, and encryption

(function() {
    const security = {
        name: 'utils/security',

        init(app) {
            console.log('[Security] Initializing security utilities');
            this.app = app;
            this.initializeEncryption();
            return this;
        },

        // HTML Sanitization
        sanitizeHTML(input) {
            if (!input) return '';
            
            // Convert to string if not already
            const str = String(input);
            
            // Create a temporary div element
            const div = document.createElement('div');
            div.textContent = str;
            
            // Return the sanitized HTML
            return div.innerHTML;
        },

        // Enhanced sanitization that allows some safe tags
        sanitizeRichHTML(input) {
            if (!input) return '';
            
            const str = String(input);
            
            // Define allowed tags and attributes
            const allowedTags = ['b', 'i', 'em', 'strong', 'code', 'pre', 'br', 'p', 'span', 'div'];
            const allowedAttributes = ['class', 'id'];
            
            // Create a temporary element
            const temp = document.createElement('div');
            temp.innerHTML = str;
            
            // Recursively clean nodes
            this.cleanNode(temp, allowedTags, allowedAttributes);
            
            return temp.innerHTML;
        },

        cleanNode(node, allowedTags, allowedAttributes) {
            const children = Array.from(node.childNodes);
            
            children.forEach(child => {
                if (child.nodeType === Node.ELEMENT_NODE) {
                    const tagName = child.tagName.toLowerCase();
                    
                    if (!allowedTags.includes(tagName)) {
                        // Replace disallowed tag with its text content
                        const text = document.createTextNode(child.textContent);
                        node.replaceChild(text, child);
                    } else {
                        // Remove disallowed attributes
                        const attributes = Array.from(child.attributes);
                        attributes.forEach(attr => {
                            if (!allowedAttributes.includes(attr.name)) {
                                child.removeAttribute(attr.name);
                            } else if (attr.name === 'class' || attr.name === 'id') {
                                // Sanitize class and id values
                                attr.value = this.sanitizeAttributeValue(attr.value);
                            }
                        });
                        
                        // Recursively clean child nodes
                        this.cleanNode(child, allowedTags, allowedAttributes);
                    }
                } else if (child.nodeType === Node.TEXT_NODE) {
                    // Text nodes are safe, no action needed
                } else {
                    // Remove other node types (comments, etc.)
                    node.removeChild(child);
                }
            });
        },

        sanitizeAttributeValue(value) {
            // Remove potentially dangerous characters from attributes
            return value.replace(/[<>"'&]/g, '').substring(0, 100);
        },

        // Input validation
        validateInput(input, type = 'text', options = {}) {
            if (!input) return { valid: false, error: 'Input is required' };
            
            const validators = {
                text: () => this.validateText(input, options),
                email: () => this.validateEmail(input),
                url: () => this.validateURL(input),
                number: () => this.validateNumber(input, options),
                json: () => this.validateJSON(input),
                command: () => this.validateCommand(input),
                filename: () => this.validateFilename(input)
            };
            
            const validator = validators[type];
            if (!validator) {
                return { valid: false, error: 'Invalid validation type' };
            }
            
            return validator();
        },

        validateText(input, options = {}) {
            const { minLength = 1, maxLength = 10000, pattern = null } = options;
            
            if (input.length < minLength) {
                return { valid: false, error: `Text must be at least ${minLength} characters` };
            }
            
            if (input.length > maxLength) {
                return { valid: false, error: `Text must not exceed ${maxLength} characters` };
            }
            
            if (pattern && !pattern.test(input)) {
                return { valid: false, error: 'Text does not match required pattern' };
            }
            
            return { valid: true };
        },

        validateEmail(email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return { valid: false, error: 'Invalid email format' };
            }
            return { valid: true };
        },

        validateURL(url) {
            try {
                const urlObj = new URL(url);
                // Only allow http and https protocols
                if (!['http:', 'https:'].includes(urlObj.protocol)) {
                    return { valid: false, error: 'Only HTTP(S) URLs are allowed' };
                }
                return { valid: true };
            } catch {
                return { valid: false, error: 'Invalid URL format' };
            }
        },

        validateNumber(input, options = {}) {
            const { min = -Infinity, max = Infinity, integer = false } = options;
            const num = Number(input);
            
            if (isNaN(num)) {
                return { valid: false, error: 'Invalid number' };
            }
            
            if (integer && !Number.isInteger(num)) {
                return { valid: false, error: 'Must be an integer' };
            }
            
            if (num < min) {
                return { valid: false, error: `Number must be at least ${min}` };
            }
            
            if (num > max) {
                return { valid: false, error: `Number must not exceed ${max}` };
            }
            
            return { valid: true };
        },

        validateJSON(input) {
            try {
                JSON.parse(input);
                return { valid: true };
            } catch {
                return { valid: false, error: 'Invalid JSON format' };
            }
        },

        validateCommand(command) {
            // Whitelist of allowed commands for MCP
            const allowedCommands = [
                '@modelcontextprotocol/server-filesystem',
                '@modelcontextprotocol/server-github',
                '@modelcontextprotocol/server-memory',
                '@modelcontextprotocol/server-postgres',
                '@modelcontextprotocol/server-slack',
                '@modelcontextprotocol/server-gdrive'
            ];
            
            if (!allowedCommands.includes(command)) {
                return { valid: false, error: 'Command not in whitelist' };
            }
            
            // Check for command injection patterns
            const dangerousPatterns = [
                /[;&|`$]/,  // Shell metacharacters
                /\.\./,     // Directory traversal
                /^-/        // Options that could be misused
            ];
            
            for (const pattern of dangerousPatterns) {
                if (pattern.test(command)) {
                    return { valid: false, error: 'Command contains dangerous characters' };
                }
            }
            
            return { valid: true };
        },

        validateFilename(filename) {
            // Check for path traversal attempts
            if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
                return { valid: false, error: 'Invalid filename' };
            }
            
            // Check for dangerous extensions
            const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.ps1'];
            const lowerFilename = filename.toLowerCase();
            
            for (const ext of dangerousExtensions) {
                if (lowerFilename.endsWith(ext)) {
                    return { valid: false, error: 'File type not allowed' };
                }
            }
            
            return { valid: true };
        },

        // Encryption utilities
        async initializeEncryption() {
            // Generate or retrieve encryption key
            this.encryptionKey = await this.getOrCreateKey();
        },

        async getOrCreateKey() {
            // SECURITY FIX: Use session-based key instead of localStorage
            // Keys are stored in memory only and regenerated each session
            // This prevents XSS attacks from stealing persistent encryption keys
            
            // Check if we already have a key in memory for this session
            if (this._sessionKey) {
                return this._sessionKey;
            }
            
            // Check session storage for temporary key (safer than localStorage)
            const sessionKeyData = sessionStorage.getItem('hj_chat_session_key');
            
            if (sessionKeyData) {
                try {
                    // Import existing session key
                    const keyData = Uint8Array.from(atob(sessionKeyData), c => c.charCodeAt(0));
                    this._sessionKey = await crypto.subtle.importKey(
                        'raw',
                        keyData,
                        { name: 'AES-GCM' },
                        false, // NOT extractable - more secure
                        ['encrypt', 'decrypt']
                    );
                    return this._sessionKey;
                } catch (error) {
                    console.warn('[Security] Failed to import session key, generating new one');
                    sessionStorage.removeItem('hj_chat_session_key');
                }
            }
            
            // Generate new session key (non-extractable for better security)
            this._sessionKey = await crypto.subtle.generateKey(
                { name: 'AES-GCM', length: 256 },
                false, // NOT extractable - cannot be stolen via XSS
                ['encrypt', 'decrypt']
            );
            
            // For key rotation support, we need to store a derived version
            // Use PBKDF2 to derive a storable key representation
            const sessionId = crypto.randomUUID();
            sessionStorage.setItem('hj_chat_session_id', sessionId);
            
            console.log('[Security] New session encryption key generated (non-extractable)');
            
            return this._sessionKey;
        },

        async encryptData(data) {
            if (!this.encryptionKey) {
                await this.initializeEncryption();
            }
            
            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(JSON.stringify(data));
            
            // Generate IV
            const iv = crypto.getRandomValues(new Uint8Array(12));
            
            // Encrypt
            const encrypted = await crypto.subtle.encrypt(
                { name: 'AES-GCM', iv },
                this.encryptionKey,
                dataBuffer
            );
            
            // Combine IV and encrypted data
            const combined = new Uint8Array(iv.length + encrypted.byteLength);
            combined.set(iv);
            combined.set(new Uint8Array(encrypted), iv.length);
            
            // Return base64 encoded
            return btoa(String.fromCharCode(...combined));
        },

        async decryptData(encryptedData) {
            if (!this.encryptionKey) {
                await this.initializeEncryption();
            }
            
            // Decode from base64
            const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
            
            // Extract IV and data
            const iv = combined.slice(0, 12);
            const data = combined.slice(12);
            
            // Decrypt
            const decrypted = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv },
                this.encryptionKey,
                data
            );
            
            // Decode and parse
            const decoder = new TextDecoder();
            const jsonString = decoder.decode(decrypted);
            return JSON.parse(jsonString);
        },

        // CSRF token generation
        generateCSRFToken() {
            const array = new Uint8Array(32);
            crypto.getRandomValues(array);
            return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
        },

        // Rate limiting
        createRateLimiter(maxRequests = 10, windowMs = 60000) {
            const requests = new Map();
            
            return (identifier) => {
                const now = Date.now();
                const userRequests = requests.get(identifier) || [];
                
                // Clean old requests
                const validRequests = userRequests.filter(time => now - time < windowMs);
                
                if (validRequests.length >= maxRequests) {
                    return { allowed: false, retryAfter: windowMs - (now - validRequests[0]) };
                }
                
                validRequests.push(now);
                requests.set(identifier, validRequests);
                
                return { allowed: true };
            };
        },

        // XSS prevention for dynamic script loading with SRI support
        createSafeScript(src, options = {}) {
            const script = document.createElement('script');
            script.src = src;

            // Add SRI (Subresource Integrity) hash if provided
            if (options.integrity) {
                script.integrity = options.integrity;
                script.crossOrigin = options.crossOrigin || 'anonymous';
            }

            // Add additional security attributes
            if (options.async !== false) {
                script.async = true;
            }
            if (options.defer) {
                script.defer = true;
            }

            return script;
        },

        // Generate SRI hash from content (for development/testing)
        async generateSRIHash(content, algorithm = 'sha384') {
            const encoder = new TextEncoder();
            const data = encoder.encode(content);
            const hashBuffer = await crypto.subtle.digest(algorithm.toUpperCase().replace('SHA', 'SHA-'), data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashBase64 = btoa(String.fromCharCode(...hashArray));
            return `${algorithm}-${hashBase64}`;
        },

        // Escape for use in HTML attributes
        escapeAttribute(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/security', security);
    }
})();