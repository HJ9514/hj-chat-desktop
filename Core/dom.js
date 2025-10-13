// DOM Module
// Handles all DOM elements and references

(function() {
    const dom = {
        name: 'dom',
        elements: {},

        init(app) {
            console.log('[DOM] Initializing DOM references');
            this.app = app;
            this.cacheElements();
            this.validateElements();
            return this;
        },

        cacheElements() {
            // Core elements
            this.elements = {
                // Chat
                chatArea: document.getElementById('chatArea'),
                userInput: document.getElementById('userInput'),
                sendBtn: document.getElementById('sendBtn'),

                // Sidebar
                sidebar: document.getElementById('sidebar'),
                sidebarToggle: document.getElementById('sidebarToggle'),
                newChatBtn: document.getElementById('newChatBtn'),
                chatList: document.getElementById('chatList'),

                // Custom Instructions
                gemsList: document.getElementById('gemsList'),
                gemsAddBtn: document.getElementById('gemsAddBtn'),

                // Files
                fileInput: document.getElementById('fileInput'),
                attachBtn: document.getElementById('attachBtn'),
                attachedFiles: document.getElementById('attachedFiles'),

                // UI
                modelSelect: document.getElementById('modelSelect'),
                statusIndicator: document.getElementById('statusIndicator'),
                voiceBtn: document.getElementById('voiceBtn'),
                themeToggle: document.getElementById('themeToggle'),
                settingsBtn: document.getElementById('settingsBtn')
            };
        },

        validateElements() {
            const required = ['chatArea', 'userInput', 'sendBtn'];
            const missing = [];

            for (const key of required) {
                if (!this.elements[key]) {
                    missing.push(key);
                    console.error(`[DOM] Required element missing: #${key}`);
                }
            }

            if (missing.length > 0) {
                // Don't throw - gracefully degrade
                console.error(`[DOM] Missing required elements: ${missing.join(', ')}`);
                if (this.app && this.app.showError) {
                    this.app.showError(`Some features unavailable. Missing: ${missing.join(', ')}`);
                }
                // Return false to indicate validation failed
                return false;
            }

            console.log('[DOM] All required elements found');
            return true;
        },

        get(elementId) {
            if (this.elements[elementId]) {
                return this.elements[elementId];
            }
            // Try to find it
            const element = document.getElementById(elementId);
            if (element) {
                this.elements[elementId] = element;
            }
            return element;
        },

        query(selector) {
            return document.querySelector(selector);
        },

        queryAll(selector) {
            return document.querySelectorAll(selector);
        },

        create(tag, className, content) {
            const element = document.createElement(tag);
            if (className) element.className = className;
            if (content) {
                if (typeof content === 'string') {
                    element.textContent = content;
                } else {
                    element.appendChild(content);
                }
            }
            return element;
        },

        clear(element) {
            if (typeof element === 'string') {
                element = this.get(element);
            }
            if (element) {
                // More efficient than removeChild loop
                element.replaceChildren();
            }
        },

        show(element) {
            if (typeof element === 'string') {
                element = this.get(element);
            }
            if (element) {
                element.style.display = '';
                element.classList.remove('hidden');
            }
        },

        hide(element) {
            if (typeof element === 'string') {
                element = this.get(element);
            }
            if (element) {
                element.style.display = 'none';
                element.classList.add('hidden');
            }
        },

        toggle(element) {
            if (typeof element === 'string') {
                element = this.get(element);
            }
            if (element) {
                if (element.style.display === 'none' || element.classList.contains('hidden')) {
                    this.show(element);
                } else {
                    this.hide(element);
                }
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('dom', dom);
    }
})();