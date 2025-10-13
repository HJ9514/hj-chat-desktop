// DOM Sanitizer Utility
// Provides safe DOM manipulation methods to prevent XSS attacks
(function() {
    'use strict';

    const DOMSanitizer = {
        name: 'utils/dom-sanitizer',

        /**
         * Safely create an element with text content
         * @param {string} tag - HTML tag name
         * @param {string} className - CSS class(es)
         * @param {string} textContent - Text content (will be escaped)
         * @returns {HTMLElement}
         */
        createElement(tag, className = '', textContent = '') {
            const element = document.createElement(tag);
            if (className) {
                element.className = className;
            }
            if (textContent) {
                element.textContent = textContent; // Safe from XSS
            }
            return element;
        },

        /**
         * Safely set HTML content using DOMPurify
         * @param {HTMLElement} element - Target element
         * @param {string} html - HTML content to sanitize and set
         */
        setHTML(element, html) {
            if (!element) return;
            
            if (window.DOMPurify) {
                element.innerHTML = window.DOMPurify.sanitize(html);
            } else {
                // Fallback: strip all HTML tags
                const div = document.createElement('div');
                div.textContent = html;
                element.innerHTML = div.innerHTML;
            }
        },

        /**
         * Safely set text content (always safe from XSS)
         * @param {HTMLElement} element - Target element
         * @param {string} text - Text content
         */
        setText(element, text) {
            if (!element) return;
            element.textContent = text;
        },

        /**
         * Safely set attribute
         * @param {HTMLElement} element - Target element
         * @param {string} attr - Attribute name
         * @param {string} value - Attribute value
         */
        setAttribute(element, attr, value) {
            if (!element) return;
            
            // Prevent dangerous attributes
            const dangerous = ['onerror', 'onload', 'onclick', 'onmouseover'];
            if (dangerous.includes(attr.toLowerCase())) {
                console.warn(`[Security] Blocked dangerous attribute: ${attr}`);
                return;
            }

            // Sanitize URL attributes
            if (['href', 'src', 'action', 'formaction'].includes(attr.toLowerCase())) {
                if (this.isSafeURL(value)) {
                    element.setAttribute(attr, value);
                } else {
                    console.warn(`[Security] Blocked unsafe URL in ${attr}: ${value}`);
                }
                return;
            }

            element.setAttribute(attr, value);
        },

        /**
         * Check if URL is safe
         * @param {string} url - URL to check
         * @returns {boolean}
         */
        isSafeURL(url) {
            if (!url) return false;

            const dangerous = [
                'javascript:',
                'data:text/html',
                'vbscript:',
                'file:',
                'about:'
            ];

            const lowerURL = url.toLowerCase().trim();
            return !dangerous.some(protocol => lowerURL.startsWith(protocol));
        },

        /**
         * Escape HTML entities
         * @param {string} text - Text to escape
         * @returns {string}
         */
        escapeHTML(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * Create a safe element with attributes
         * @param {string} tag - HTML tag
         * @param {Object} attributes - Attributes to set
         * @param {string} content - Text content
         * @returns {HTMLElement}
         */
        createSafeElement(tag, attributes = {}, content = '') {
            const element = document.createElement(tag);

            // Set attributes safely
            for (const [key, value] of Object.entries(attributes)) {
                this.setAttribute(element, key, value);
            }

            // Set content safely
            if (content) {
                element.textContent = content;
            }

            return element;
        },

        /**
         * Safely append multiple children to parent
         * @param {HTMLElement} parent - Parent element
         * @param {Array<HTMLElement>} children - Child elements
         */
        appendChildren(parent, children) {
            if (!parent || !Array.isArray(children)) return;

            const fragment = document.createDocumentFragment();
            children.forEach(child => {
                if (child instanceof HTMLElement) {
                    fragment.appendChild(child);
                }
            });
            parent.appendChild(fragment);
        },

        /**
         * Sanitize and build server item HTML (for MCP)
         * @param {Object} server - Server configuration
         * @returns {HTMLElement}
         */
        createServerItem(server) {
            const serverItem = document.createElement('div');
            serverItem.className = 'mcp-server-item';

            const serverInfo = document.createElement('div');
            serverInfo.className = 'server-info';

            const icon = document.createElement('span');
            icon.className = 'server-icon';
            icon.textContent = server.icon || '🔧';

            const details = document.createElement('div');
            details.className = 'server-details';

            const name = document.createElement('div');
            name.className = 'server-name';
            name.textContent = server.name || 'Unknown';

            const command = document.createElement('div');
            command.className = 'server-command';
            command.textContent = `${server.command || ''} ${(server.args || []).join(' ')}`;

            details.appendChild(name);
            details.appendChild(command);
            serverInfo.appendChild(icon);
            serverInfo.appendChild(details);
            serverItem.appendChild(serverInfo);

            return serverItem;
        },

        /**
         * Create notification element safely
         * @param {string} message - Notification message
         * @param {string} type - Notification type
         * @param {string} icon - Icon emoji
         * @returns {HTMLElement}
         */
        createNotification(message, type = 'info', icon = 'ℹ️') {
            const notification = document.createElement('div');
            notification.className = `notification notification-${type}`;

            const container = document.createElement('div');
            container.style.cssText = 'display: flex; align-items: center; gap: 10px;';

            const iconSpan = document.createElement('span');
            iconSpan.style.fontSize = '18px';
            iconSpan.textContent = icon;

            const messageSpan = document.createElement('span');
            messageSpan.textContent = message; // Safe from XSS

            container.appendChild(iconSpan);
            container.appendChild(messageSpan);
            notification.appendChild(container);

            return notification;
        }
    };

    // Register module if app exists
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/dom-sanitizer', DOMSanitizer);
    }

    // Export to global scope
    window.DOMSanitizer = DOMSanitizer;
})();
