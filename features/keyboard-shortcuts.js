/**
 * Keyboard Shortcuts Module
 * Displays help overlay and handles global keyboard shortcuts for the application.
 * Provides Ctrl+? shortcut to show help modal with all available shortcuts.
 * @module features/keyboard-shortcuts
 */

(function() {
    const keyboardShortcuts = {
        name: 'features/keyboard-shortcuts',
        isOpen: false,

        /**
         * Keyboard shortcuts definition organized by category
         * @type {Object.<string, Array<{keys: string[], action: string, handler: string|null}>>}
         */
        shortcuts: {
            'General': [
                { keys: ['Ctrl', '?'], action: 'Show this help', handler: null },
                { keys: ['Ctrl', 'N'], action: 'New chat', handler: 'newChat' },
                { keys: ['Ctrl', 'K'], action: 'Clear chat', handler: 'clearChat' },
                { keys: ['Ctrl', 'E'], action: 'Export chat', handler: 'exportChat' },
                { keys: ['Ctrl', 'T'], action: 'Toggle theme', handler: 'toggleTheme' },
                { keys: ['Ctrl', 'B'], action: 'Toggle sidebar', handler: 'toggleSidebar' },
                { keys: ['Ctrl', 'H'], action: 'Chat history', handler: 'chatHistory' },
                { keys: ['Ctrl', ','], action: 'Open settings', handler: 'openSettings' }
            ],
            'Messaging': [
                { keys: ['Enter'], action: 'Send message', handler: null },
                { keys: ['Shift', 'Enter'], action: 'New line', handler: null },
                { keys: ['Ctrl', 'L'], action: 'Focus input', handler: 'focusInput' },
                { keys: ['Ctrl', 'F'], action: 'Search in chat', handler: 'searchChat' },
                { keys: ['Ctrl', 'Shift', 'V'], action: 'Voice input', handler: 'voiceInput' }
            ],
            'Navigation': [
                { keys: ['Ctrl', '↑'], action: 'Previous chat', handler: 'previousChat' },
                { keys: ['Ctrl', '↓'], action: 'Next chat', handler: 'nextChat' },
                { keys: ['Ctrl', '1-9'], action: 'Switch to chat #', handler: null }
            ],
            'MCP': [
                { keys: ['Ctrl', 'M'], action: 'Toggle MCP panel', handler: 'toggleMCP' },
                { keys: ['Ctrl', 'Shift', 'M'], action: 'MCP toolbox', handler: 'mcpToolbox' },
                { keys: ['Ctrl', 'Shift', 'F'], action: 'Search files (if filesystem connected)', handler: null }
            ]
        },

        /**
         * Initializes the keyboard shortcuts module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Keyboard Shortcuts] Initializing keyboard shortcuts');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Keyboard Shortcuts] Required modules not available');
                return this;
            }

            this.setupEventHandlers();
            this.registerGlobalShortcuts();

            return this;
        },

        setupEventHandlers() {
            // Listen for keyboard events
            document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        },

        registerGlobalShortcuts() {
            // Create help button in header (optional)
            this.addHelpButton();
        },

        addHelpButton() {
            const headerActions = this.dom.get('headerActions');
            if (!headerActions) return;

            const helpBtn = this.dom.create('button', 'btn-icon');
            helpBtn.id = 'keyboardHelpBtn';
            helpBtn.title = 'Keyboard Shortcuts (Ctrl+?)';
            helpBtn.setAttribute('aria-label', 'Show keyboard shortcuts');
            helpBtn.textContent = '⌨';

            helpBtn.onclick = () => this.showShortcuts();

            // Insert before settings button
            const settingsBtn = this.dom.get('settingsBtn');
            if (settingsBtn) {
                headerActions.insertBefore(helpBtn, settingsBtn);
            } else {
                headerActions.appendChild(helpBtn);
            }
        },

        /**
         * Handles keyboard events and executes appropriate actions
         * @param {KeyboardEvent} e - The keyboard event
         */
        handleKeyPress(e) {
            // Check for Ctrl+? (show help)
            if (e.ctrlKey && e.key === '/' && e.shiftKey) {
                e.preventDefault();
                this.toggleShortcuts();
                return;
            }

            // Close shortcuts modal on Escape
            if (e.key === 'Escape' && this.isOpen) {
                e.preventDefault();
                this.hideShortcuts();
                return;
            }

            // Don't handle shortcuts when typing in input fields
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                // Except for Ctrl+? which should always work
                return;
            }

            // Handle other shortcuts
            if (e.ctrlKey) {
                this.handleCtrlShortcut(e);
            }
        },

        handleCtrlShortcut(e) {
            const key = e.key.toLowerCase();

            switch(key) {
                case 'n':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('newChat');
                    }
                    break;
                case 'k':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('clearChat');
                    }
                    break;
                case 'e':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('exportChat');
                    }
                    break;
                case 't':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('toggleTheme');
                    }
                    break;
                case 'b':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('toggleSidebar');
                    }
                    break;
                case 'h':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('chatHistory');
                    }
                    break;
                case ',':
                    e.preventDefault();
                    this.triggerAction('openSettings');
                    break;
                case 'l':
                    if (!e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('focusInput');
                    }
                    break;
                case 'm':
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.triggerAction('mcpToolbox');
                    } else {
                        this.triggerAction('toggleMCP');
                    }
                    break;
                case 'v':
                    if (e.shiftKey) {
                        e.preventDefault();
                        this.triggerAction('voiceInput');
                    }
                    break;
                case 'arrowup':
                    e.preventDefault();
                    this.triggerAction('previousChat');
                    break;
                case 'arrowdown':
                    e.preventDefault();
                    this.triggerAction('nextChat');
                    break;
            }
        },

        /**
         * Triggers a specific action by name
         * @param {string} action - The name of the action to trigger
         */
        triggerAction(action) {
            console.log('[Keyboard Shortcuts] Triggering action:', action);

            switch(action) {
                case 'newChat':
                    const newChatBtn = this.dom.get('newChatBtn');
                    if (newChatBtn) newChatBtn.click();
                    break;
                case 'clearChat':
                    const clearChatBtn = this.dom.get('clearChatBtn');
                    if (clearChatBtn) clearChatBtn.click();
                    break;
                case 'exportChat':
                    const exportChatBtn = this.dom.get('exportChatBtn');
                    if (exportChatBtn) exportChatBtn.click();
                    break;
                case 'toggleTheme':
                    const themeToggle = this.dom.get('themeToggle');
                    if (themeToggle) themeToggle.click();
                    break;
                case 'toggleSidebar':
                    const sidebarToggle = this.dom.get('sidebarToggle');
                    if (sidebarToggle) sidebarToggle.click();
                    break;
                case 'chatHistory':
                    const chatHistoryToggle = this.dom.get('chatHistoryToggle');
                    if (chatHistoryToggle) chatHistoryToggle.click();
                    break;
                case 'openSettings':
                    const settingsBtn = this.dom.get('settingsBtn');
                    if (settingsBtn) settingsBtn.click();
                    break;
                case 'focusInput':
                    const userInput = this.dom.get('userInput');
                    if (userInput) userInput.focus();
                    break;
                case 'searchChat':
                    const chatSearch = this.app.getModule('features/chat-search');
                    if (chatSearch) chatSearch.openSearch();
                    break;
                case 'voiceInput':
                    const voiceBtn = this.dom.get('voiceBtn');
                    if (voiceBtn) voiceBtn.click();
                    break;
                case 'toggleMCP':
                    const mcpToggle = this.dom.get('mcpToggle');
                    if (mcpToggle) mcpToggle.click();
                    break;
                case 'mcpToolbox':
                    const mcpToolboxBtn = this.dom.get('mcpToolboxBtn');
                    if (mcpToolboxBtn) mcpToolboxBtn.click();
                    break;
                case 'previousChat':
                case 'nextChat':
                    // Could be implemented later with chat history navigation
                    console.log('[Keyboard Shortcuts] Chat navigation not yet implemented');
                    break;
            }
        },

        toggleShortcuts() {
            if (this.isOpen) {
                this.hideShortcuts();
            } else {
                this.showShortcuts();
            }
        },

        /**
         * Shows the keyboard shortcuts modal
         */
        showShortcuts() {
            if (this.isOpen) return;

            console.log('[Keyboard Shortcuts] Showing shortcuts modal');

            const modal = this.createShortcutsModal();
            document.body.appendChild(modal);

            this.isOpen = true;

            // Add fade-in animation
            requestAnimationFrame(() => {
                modal.style.opacity = '1';
            });
        },

        /**
         * Hides the keyboard shortcuts modal
         */
        hideShortcuts() {
            console.log('[Keyboard Shortcuts] Hiding shortcuts modal');

            const modal = document.getElementById('shortcutsModal');
            if (modal) {
                modal.style.opacity = '0';
                setTimeout(() => {
                    modal.remove();
                    this.isOpen = false;
                }, 200);
            }
        },

        createShortcutsModal() {
            const modal = this.dom.create('div', 'shortcuts-modal');
            modal.id = 'shortcutsModal';
            modal.style.opacity = '0';
            modal.style.transition = 'opacity 0.2s ease';

            // Click outside to close
            modal.onclick = (e) => {
                if (e.target === modal) {
                    this.hideShortcuts();
                }
            };

            const content = this.dom.create('div', 'shortcuts-content');

            // Header
            const header = this.dom.create('h2');
            header.textContent = '⌨️ Keyboard Shortcuts';
            content.appendChild(header);

            // Categories
            Object.entries(this.shortcuts).forEach(([category, shortcuts]) => {
                const section = this.createShortcutSection(category, shortcuts);
                content.appendChild(section);
            });

            // Close button
            const closeBtn = this.dom.create('button', 'close-shortcuts btn-primary');
            closeBtn.textContent = 'Close (Esc)';
            closeBtn.onclick = () => this.hideShortcuts();
            content.appendChild(closeBtn);

            modal.appendChild(content);
            return modal;
        },

        createShortcutSection(category, shortcuts) {
            const section = this.dom.create('div', 'shortcut-category');

            const heading = this.dom.create('h3');
            heading.textContent = category;
            section.appendChild(heading);

            const list = this.dom.create('div', 'shortcut-list');

            shortcuts.forEach(shortcut => {
                const item = this.createShortcutItem(shortcut);
                list.appendChild(item);
            });

            section.appendChild(list);
            return section;
        },

        createShortcutItem(shortcut) {
            const item = this.dom.create('div', 'shortcut-item');

            // Keys
            const keys = this.dom.create('div', 'shortcut-keys');
            shortcut.keys.forEach((key, index) => {
                const kbd = this.dom.create('kbd');
                kbd.textContent = key;
                keys.appendChild(kbd);

                if (index < shortcut.keys.length - 1) {
                    const plus = this.dom.create('span');
                    plus.textContent = ' + ';
                    keys.appendChild(plus);
                }
            });
            item.appendChild(keys);

            // Action
            const action = this.dom.create('div', 'shortcut-action');
            action.textContent = shortcut.action;
            item.appendChild(action);

            return item;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/keyboard-shortcuts', keyboardShortcuts);
    }
})();
