// Helpers Utility Module
// Common utility functions

(function() {
    const helpers = {
        name: 'utils/helpers',

        init(app) {
            console.log('[Helpers] Initializing helpers module');
            this.app = app;
            return this;
        },

        // Format timestamp
        formatTime(timestamp) {
            const date = new Date(timestamp);
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        },

        formatDate(timestamp) {
            const date = new Date(timestamp);
            return date.toLocaleDateString();
        },

        formatRelativeTime(timestamp) {
            const now = Date.now();
            const diff = now - timestamp;

            const minutes = Math.floor(diff / 60000);
            const hours = Math.floor(diff / 3600000);
            const days = Math.floor(diff / 86400000);

            if (minutes < 1) return 'just now';
            if (minutes < 60) return `${minutes}m ago`;
            if (hours < 24) return `${hours}h ago`;
            if (days < 30) return `${days}d ago`;
            return this.formatDate(timestamp);
        },

        // Format file size
        formatFileSize(bytes) {
            if (bytes === 0) return '0 Bytes';

            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));

            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        },

        // Truncate text
        truncate(text, maxLength = 50) {
            if (!text) return '';
            if (text.length <= maxLength) return text;
            return text.substring(0, maxLength) + '...';
        },

        // Escape HTML
        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        // Parse markdown (basic) - PRODUCTION SECURE VERSION
        parseMarkdown(text) {
            if (!text) return '';
            
            // Use the security module's sanitization first
            const security = this.app?.getModule('utils/security');
            if (security) {
                text = security.sanitizeHTML(text);
            }

            // Process markdown with safe replacements using regex that prevents nested HTML
            let processed = text;
            
            // Headers (only at start of line)
            processed = processed.replace(/^### ([^\n<>]+)$/gim, '<h3>$1</h3>');
            processed = processed.replace(/^## ([^\n<>]+)$/gim, '<h2>$1</h2>');
            processed = processed.replace(/^# ([^\n<>]+)$/gim, '<h1>$1</h1>');

            // Bold - only simple text, no nested tags
            processed = processed.replace(/\*\*([^*<>\n]+?)\*\*/g, '<strong>$1</strong>');
            
            // Italic - only simple text, no nested tags  
            processed = processed.replace(/\*([^*<>\n]+?)\*/g, '<em>$1</em>');

            // Links - strict validation and sanitization
            processed = processed.replace(/\[([^\]<>]+?)\]\(([^)<>\s]+?)\)/g, (match, linkText, url) => {
                const sanitizedUrl = this.sanitizeUrl(url);
                if (sanitizedUrl) {
                    return `<a href="${sanitizedUrl}" target="_blank" rel="noopener noreferrer">${linkText}</a>`;
                }
                return linkText; // Return just text if URL is invalid
            });

            // Code blocks - prevent execution
            processed = processed.replace(/```([\s\S]*?)```/g, (match, code) => {
                const safeCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `<pre><code>${safeCode}</code></pre>`;
            });

            // Inline code - prevent execution
            processed = processed.replace(/`([^`<>]+?)`/g, (match, code) => {
                const safeCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `<code>${safeCode}</code>`;
            });

            // Line breaks
            processed = processed.replace(/\n/g, '<br>');

            // Final sanitization with DOMPurify
            if (window.DOMPurify) {
                const config = {
                    ALLOWED_TAGS: ['h1', 'h2', 'h3', 'strong', 'em', 'a', 'code', 'pre', 'br'],
                    ALLOWED_ATTR: ['href', 'target', 'rel'],
                    ALLOW_DATA_ATTR: false,
                    SAFE_FOR_TEMPLATES: true
                };
                return window.DOMPurify.sanitize(processed, config);
            }

            return processed;
        },

        // Validate and sanitize URLs - PRODUCTION SECURE VERSION
        sanitizeUrl(url) {
            if (!url || typeof url !== 'string') return null;

            // Remove any whitespace and control characters
            url = url.trim().replace(/[\x00-\x1f\x7f-\x9f]/g, '');
            
            // Maximum URL length
            if (url.length > 2048) return null;

            // Block dangerous protocols
            const dangerousProtocols = [
                'javascript:', 'data:', 'vbscript:', 'file:', 'about:', 'chrome:', 'chrome-extension:',
                'moz-extension:', 'ms-browser-extension:', 'view-source:', 'resource:', 'blob:'
            ];

            const lowerUrl = url.toLowerCase();
            for (const protocol of dangerousProtocols) {
                if (lowerUrl.startsWith(protocol)) {
                    return null;
                }
            }
            
            // Check for encoded dangerous protocols
            const decoded = this.decodeURISafe(url);
            if (decoded !== url) {
                for (const protocol of dangerousProtocols) {
                    if (decoded.toLowerCase().includes(protocol)) {
                        return null;
                    }
                }
            }

            // Allow only safe protocols
            const safeProtocols = ['http://', 'https://', 'mailto:', 'tel:'];
            const isAbsolute = safeProtocols.some(protocol =>
                lowerUrl.startsWith(protocol)
            );
            
            // Handle relative URLs
            if (!isAbsolute) {
                // Allow fragments and relative paths
                if (url.startsWith('#') || url.startsWith('/')) {
                    return url;
                }
                // Reject anything else that might be dangerous
                if (url.includes(':')) {
                    return null;
                }
                // Prepend https:// for domain-like URLs
                if (/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(url)) {
                    return 'https://' + url;
                }
                return null;
            }

            // Additional validation for absolute URLs
            try {
                const urlObj = new URL(url);
                
                // Block localhost and private IPs in production
                if (window.location.hostname !== 'localhost') {
                    const hostname = urlObj.hostname;
                    if (hostname === 'localhost' || 
                        hostname.startsWith('127.') ||
                        hostname.startsWith('192.168.') ||
                        hostname.startsWith('10.') ||
                        /^172\.(1[6-9]|2[0-9]|3[01])\./.test(hostname)) {
                        return null;
                    }
                }
                
                return urlObj.toString();
            } catch (e) {
                return null;
            }
        },
        
        // Safe URI decode that prevents double encoding attacks
        decodeURISafe(str) {
            try {
                // Only decode once to prevent double encoding attacks
                return decodeURIComponent(str);
            } catch (e) {
                return str;
            }
        },

        // Debounce function
        debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        },

        // Throttle function
        throttle(func, limit) {
            let inThrottle;
            return function(...args) {
                if (!inThrottle) {
                    func.apply(this, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        },

        // Generate unique ID
        generateId(prefix = 'id') {
            return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        },

        // Deep clone object
        deepClone(obj) {
            if (obj === null || typeof obj !== 'object') return obj;
            if (obj instanceof Date) return new Date(obj.getTime());
            if (obj instanceof Array) return obj.map(item => this.deepClone(item));
            if (obj instanceof Object) {
                const cloned = {};
                for (const key in obj) {
                    if (obj.hasOwnProperty(key)) {
                        cloned[key] = this.deepClone(obj[key]);
                    }
                }
                return cloned;
            }
        },

        // Check if mobile device
        isMobile() {
            return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        },

        // Copy to clipboard
        async copyToClipboard(text) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (err) {
                // Fallback
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                const success = document.execCommand('copy');
                document.body.removeChild(textarea);
                return success;
            }
        },

        // Download data as file
        downloadFile(data, filename, type = 'text/plain') {
            const blob = new Blob([data], { type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        },

        // Get URL parameters
        getUrlParams() {
            const params = {};
            const searchParams = new URLSearchParams(window.location.search);
            for (const [key, value] of searchParams) {
                params[key] = value;
            }
            return params;
        },

        // Format number with commas
        formatNumber(num) {
            return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        },

        // Validate email
        isValidEmail(email) {
            const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return re.test(email);
        },

        // Color utilities
        hexToRgb(hex) {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        },

        rgbToHex(r, g, b) {
            return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/helpers', helpers);
    }
})();