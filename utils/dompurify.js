// DOMPurify - Minimal implementation for HTML sanitization
(function() {
    'use strict';

    // Whitelist of allowed tags
    const ALLOWED_TAGS = [
        'a', 'b', 'i', 'em', 'strong', 'code', 'pre', 'blockquote',
        'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'span', 'div', 'img', 'hr', 'table', 'thead', 'tbody', 'tr', 'td', 'th'
    ];

    // Whitelist of allowed attributes
    const ALLOWED_ATTR = [
        'href', 'title', 'target', 'rel', 'class', 'id', 'alt', 'src',
        'width', 'height', 'colspan', 'rowspan'
    ];

    // URL schemes whitelist
    const ALLOWED_SCHEMES = ['http:', 'https:', 'mailto:', 'tel:'];

    class DOMPurify {
        constructor() {
            this.config = {
                ALLOWED_TAGS,
                ALLOWED_ATTR,
                ALLOWED_SCHEMES,
                ALLOW_DATA_ATTR: false,
                ALLOW_ARIA_ATTR: true,
                KEEP_CONTENT: true,
                SAFE_FOR_TEMPLATES: true
            };
        }

        sanitize(dirty, config = {}) {
            if (!dirty) return '';

            // Merge config
            const cfg = { ...this.config, ...config };

            // Create a temporary container
            const container = document.createElement('div');
            container.innerHTML = String(dirty);

            // Clean the DOM tree
            this.cleanNode(container, cfg);

            return container.innerHTML;
        }

        cleanNode(node, config) {
            // Process all child nodes
            const children = Array.from(node.childNodes);

            for (const child of children) {
                if (child.nodeType === 1) { // Element node
                    this.cleanElement(child, config);
                } else if (child.nodeType === 3) { // Text node
                    // Text nodes are safe
                    continue;
                } else {
                    // Remove other node types
                    child.remove();
                }
            }
        }

        cleanElement(element, config) {
            const tagName = element.tagName.toLowerCase();

            // Check if tag is allowed
            if (!config.ALLOWED_TAGS.includes(tagName)) {
                if (config.KEEP_CONTENT) {
                    // Keep the content but remove the tag
                    const parent = element.parentNode;
                    while (element.firstChild) {
                        parent.insertBefore(element.firstChild, element);
                    }
                    element.remove();
                } else {
                    element.remove();
                }
                return;
            }

            // Clean attributes
            const attributes = Array.from(element.attributes);
            for (const attr of attributes) {
                if (!this.isAttributeAllowed(attr, element, config)) {
                    element.removeAttribute(attr.name);
                }
            }

            // Recursively clean children
            this.cleanNode(element, config);
        }

        isAttributeAllowed(attr, element, config) {
            const name = attr.name.toLowerCase();
            const value = attr.value;

            // Check against whitelist
            if (!config.ALLOWED_ATTR.includes(name)) {
                // Allow ARIA attributes if configured
                if (config.ALLOW_ARIA_ATTR && name.startsWith('aria-')) {
                    return true;
                }
                // Allow data attributes if configured
                if (config.ALLOW_DATA_ATTR && name.startsWith('data-')) {
                    return true;
                }
                return false;
            }

            // Special validation for URLs
            if (['href', 'src'].includes(name)) {
                return this.isURLSafe(value, config);
            }

            // Prevent JavaScript execution
            if (value.toLowerCase().includes('javascript:') ||
                value.toLowerCase().includes('data:text/html') ||
                value.includes('on')) {
                return false;
            }

            return true;
        }

        isURLSafe(url, config) {
            try {
                const urlObj = new URL(url, window.location.href);

                // Check scheme
                if (!config.ALLOWED_SCHEMES.includes(urlObj.protocol)) {
                    return false;
                }

                // Additional checks
                if (urlObj.protocol === 'javascript:' ||
                    urlObj.protocol === 'data:' ||
                    urlObj.protocol === 'vbscript:') {
                    return false;
                }

                return true;
            } catch {
                // Relative URLs are generally safe
                return !url.includes(':');
            }
        }

        // Sanitize for display in templates
        sanitizeForTemplate(dirty) {
            return this.sanitize(dirty, {
                ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'code', 'span'],
                ALLOWED_ATTR: ['class'],
                SAFE_FOR_TEMPLATES: true
            });
        }
    }

    // Export to global scope
    window.DOMPurify = new DOMPurify();
})();