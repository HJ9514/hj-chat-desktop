// DOM Cache Module
// Caches frequently accessed DOM elements to improve performance

(function() {
    const domCache = {
        name: 'dom-cache',
        cache: new Map(),

        init(app) {
            console.log('[DOMCache] Initializing DOM cache');
            this.app = app;
            // Delay initialization to ensure DOM is ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initializeCache());
            } else {
                // DOM is already ready
                setTimeout(() => this.initializeCache(), 100);
            }
            return this;
        },

        initializeCache() {
            // Cache commonly used elements on init
            const commonElements = [
                'chatArea',
                'userInput',
                'sendBtn',
                'modelSelect',
                'sidebar',
                'gemsList',
                'chatList',
                'statusBar',
                'attachedFiles',
                'newChatBtn',
                'themeToggle',
                'settingsBtn'
            ];

            commonElements.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    this.cache.set(id, element);
                }
            });

            console.log(`[DOMCache] Cached ${this.cache.size} elements`);
        },

        get(selector) {
            // Check cache first
            if (this.cache.has(selector)) {
                return this.cache.get(selector);
            }

            // Try to find element
            let element = null;

            // Check if it's an ID
            if (selector.startsWith('#') || !selector.includes('.') && !selector.includes('[')) {
                const id = selector.replace('#', '');
                element = document.getElementById(id);
                if (element) {
                    this.cache.set(selector, element);
                }
            } else {
                // It's a more complex selector, cache with caution
                element = document.querySelector(selector);
                // Only cache if it's a stable element (not dynamically created)
                if (element && this.isStableElement(element)) {
                    this.cache.set(selector, element);
                }
            }

            return element;
        },

        getAll(selector) {
            // For querySelectorAll, don't cache as collections can change
            return document.querySelectorAll(selector);
        },

        isStableElement(element) {
            // Check if element is likely to be stable (not in chat area, not a message)
            const unstableParents = ['chatArea', 'gemsList', 'chatList'];
            const unstableClasses = ['message', 'gem-item', 'chat-item', 'notification'];

            for (const parentId of unstableParents) {
                const parent = document.getElementById(parentId);
                if (parent && parent.contains(element)) {
                    return false;
                }
            }

            for (const className of unstableClasses) {
                if (element.classList.contains(className)) {
                    return false;
                }
            }

            return true;
        },

        invalidate(selector) {
            // Remove from cache when element might have changed
            if (selector) {
                this.cache.delete(selector);
            } else {
                // Clear entire cache
                this.cache.clear();
                this.initializeCache();
            }
        },

        // Helper method to update cached element if it exists
        update(selector, element) {
            if (element) {
                this.cache.set(selector, element);
            } else {
                this.cache.delete(selector);
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('dom-cache', domCache);
    }
})();