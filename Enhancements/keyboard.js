// Keyboard Shortcuts Module
// Adds keyboard navigation and shortcuts

(function() {
    const keyboard = {
        name: 'enhancements/keyboard',

        init(app) {
            console.log('[Keyboard] Initializing keyboard shortcuts');
            this.app = app;
            this.setupShortcuts();
            this.addAccessibilityFeatures();
            return this;
        },

        shortcuts: {
            // Global shortcuts
            'ctrl+k': 'focusSearch',
            'ctrl+/': 'showShortcuts',
            'ctrl+,': 'openSettings',
            'ctrl+b': 'toggleSidebar',
            'ctrl+n': 'newChat',
            'ctrl+d': 'deleteCurrentChat',
            'ctrl+e': 'exportChat',
            'ctrl+shift+c': 'clearChat',
            'escape': 'cancelAction',

            // Navigation
            'alt+up': 'previousChat',
            'alt+down': 'nextChat',
            'alt+left': 'focusSidebar',
            'alt+right': 'focusMessages',

            // Message shortcuts
            'ctrl+enter': 'sendMessage',
            'shift+enter': 'newLine',
            'ctrl+l': 'clearInput',
            'ctrl+z': 'undo',
            'ctrl+y': 'redo',

            // Theme shortcuts
            'ctrl+shift+d': 'toggleTheme',
            'ctrl+shift+n': 'nightMode',
            'ctrl+shift+l': 'dayMode',

            // Custom Instructions shortcuts
            'ctrl+1': 'selectInstruction1',
            'ctrl+2': 'selectInstruction2',
            'ctrl+3': 'selectInstruction3',
            'ctrl+4': 'selectInstruction4',
            'ctrl+0': 'resetInstruction'
        },

        setupShortcuts() {
            // Main keyboard event handler
            document.addEventListener('keydown', (e) => {
                const key = this.getKeyCombo(e);
                const action = this.shortcuts[key];

                if (action) {
                    e.preventDefault();
                    this.executeAction(action, e);
                }

                // Additional shortcuts for navigation
                this.handleNavigation(e);
            });

            // Add visual indicators
            this.addShortcutHints();
        },

        getKeyCombo(e) {
            const parts = [];

            if (e.ctrlKey || e.metaKey) parts.push('ctrl');
            if (e.altKey) parts.push('alt');
            if (e.shiftKey) parts.push('shift');

            // Get the key
            let key = e.key.toLowerCase();
            if (key === ' ') key = 'space';
            if (key === 'arrowup') key = 'up';
            if (key === 'arrowdown') key = 'down';
            if (key === 'arrowleft') key = 'left';
            if (key === 'arrowright') key = 'right';

            parts.push(key);

            return parts.join('+');
        },

        executeAction(action, event) {
            console.log(`[Keyboard] Executing action: ${action}`);

            const actions = {
                focusSearch: () => {
                    const search = document.querySelector('.search-input');
                    if (search) search.focus();
                },

                showShortcuts: () => {
                    this.showShortcutsModal();
                },

                toggleSidebar: () => {
                    this.app.events.publish('toggleSidebar');
                },

                newChat: () => {
                    this.app.events.publish('newChat');
                },

                deleteCurrentChat: () => {
                    if (confirm('Delete current chat?')) {
                        const currentChatId = this.app.state.currentChatId;
                        if (currentChatId) {
                            const sidebar = this.app.getModule('ui/sidebar');
                            sidebar?.deleteChat(currentChatId);
                        }
                    }
                },

                exportChat: () => {
                    this.app.events.publish('exportChat');
                },

                clearChat: () => {
                    if (confirm('Clear current chat?')) {
                        this.app.events.publish('clearChat');
                    }
                },

                sendMessage: () => {
                    const sendBtn = document.querySelector('.send-btn');
                    if (sendBtn) sendBtn.click();
                },

                clearInput: () => {
                    const input = document.getElementById('messageInput');
                    if (input) {
                        input.value = '';
                        input.focus();
                    }
                },

                toggleTheme: () => {
                    const theme = this.app.getModule('features/theme');
                    if (theme) {
                        const modes = ['night', 'day', 'system'];
                        const current = theme.currentMode;
                        const nextIndex = (modes.indexOf(current) + 1) % modes.length;
                        theme.setMode(modes[nextIndex]);
                    }
                },

                nightMode: () => {
                    const theme = this.app.getModule('features/theme');
                    theme?.setMode('night');
                },

                dayMode: () => {
                    const theme = this.app.getModule('features/theme');
                    theme?.setMode('day');
                },

                previousChat: () => {
                    this.navigateChats(-1);
                },

                nextChat: () => {
                    this.navigateChats(1);
                },

                focusSidebar: () => {
                    const firstChat = document.querySelector('.chat-item');
                    if (firstChat) firstChat.focus();
                },

                focusMessages: () => {
                    const input = document.getElementById('messageInput');
                    if (input) input.focus();
                },

                selectInstruction1: () => this.selectInstructionByIndex(0),
                selectInstruction2: () => this.selectInstructionByIndex(1),
                selectInstruction3: () => this.selectInstructionByIndex(2),
                selectInstruction4: () => this.selectInstructionByIndex(3),

                resetInstruction: () => {
                    const instructions = this.app.getModule('features/instructions');
                    instructions?.selectInstruction(null);
                },

                cancelAction: () => {
                    // Close any open modals
                    const modals = document.querySelectorAll('.modal-overlay');
                    modals.forEach(modal => modal.remove());

                    // Clear focus
                    document.activeElement?.blur();
                }
            };

            const fn = actions[action];
            if (fn) fn();
        },

        navigateChats(direction) {
            const chats = Array.from(document.querySelectorAll('.chat-item'));
            const currentChat = chats.find(chat => chat.classList.contains('active'));

            if (currentChat) {
                const currentIndex = chats.indexOf(currentChat);
                const newIndex = currentIndex + direction;

                if (newIndex >= 0 && newIndex < chats.length) {
                    chats[newIndex].querySelector('.chat-info')?.click();
                }
            } else if (chats.length > 0) {
                chats[0].querySelector('.chat-info')?.click();
            }
        },

        selectInstructionByIndex(index) {
            const instructions = document.querySelectorAll('.instruction-item');
            if (instructions[index]) {
                instructions[index].click();
            }
        },

        handleNavigation(e) {
            // Tab navigation improvements
            if (e.key === 'Tab') {
                const focusableElements = this.getFocusableElements();
                const currentIndex = focusableElements.indexOf(document.activeElement);

                if (e.shiftKey) {
                    // Backward navigation
                    if (currentIndex === 0) {
                        e.preventDefault();
                        focusableElements[focusableElements.length - 1].focus();
                    }
                } else {
                    // Forward navigation
                    if (currentIndex === focusableElements.length - 1) {
                        e.preventDefault();
                        focusableElements[0].focus();
                    }
                }
            }

            // Arrow key navigation in chat list
            if (document.activeElement?.classList.contains('chat-item')) {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const chats = Array.from(document.querySelectorAll('.chat-item'));
                    const currentIndex = chats.indexOf(document.activeElement);
                    const newIndex = e.key === 'ArrowUp' ? currentIndex - 1 : currentIndex + 1;

                    if (newIndex >= 0 && newIndex < chats.length) {
                        chats[newIndex].focus();
                    }
                }

                if (e.key === 'Enter') {
                    document.activeElement.querySelector('.chat-info')?.click();
                }
            }
        },

        getFocusableElements() {
            const selector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
            return Array.from(document.querySelectorAll(selector))
                .filter(el => !el.disabled && el.offsetParent !== null);
        },

        addShortcutHints() {
            // Add tooltips with shortcuts
            const elements = [
                { selector: '#newChatBtn', shortcut: 'Ctrl+N' },
                { selector: '#toggleSidebarBtn', shortcut: 'Ctrl+B' },
                { selector: '.send-btn', shortcut: 'Ctrl+Enter' },
                { selector: '#exportBtn', shortcut: 'Ctrl+E' },
                { selector: '#clearChatBtn', shortcut: 'Ctrl+Shift+C' }
            ];

            elements.forEach(({ selector, shortcut }) => {
                const el = document.querySelector(selector);
                if (el) {
                    const currentTitle = el.getAttribute('title') || '';
                    el.setAttribute('title', `${currentTitle} (${shortcut})`);
                    el.setAttribute('aria-keyshortcuts', shortcut.toLowerCase());
                }
            });
        },

        showShortcutsModal() {
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal-content" style="max-width: 600px;">
                    <div class="modal-header">
                        <h2>Keyboard Shortcuts</h2>
                        <button onclick="this.closest('.modal-overlay').remove()" style="float: right;">✕</button>
                    </div>
                    <div class="modal-body" style="font-family: monospace;">
                        <div class="shortcut-section">
                            <h3 style="color: var(--accent-primary); margin-bottom: 10px;">General</h3>
                            <div class="shortcut-item">Ctrl+K - Focus search</div>
                            <div class="shortcut-item">Ctrl+B - Toggle sidebar</div>
                            <div class="shortcut-item">Ctrl+N - New chat</div>
                            <div class="shortcut-item">Ctrl+D - Delete current chat</div>
                            <div class="shortcut-item">Ctrl+E - Export chat</div>
                            <div class="shortcut-item">Ctrl+Shift+C - Clear chat</div>
                            <div class="shortcut-item">Ctrl+/ - Show this help</div>
                        </div>

                        <div class="shortcut-section" style="margin-top: 20px;">
                            <h3 style="color: var(--accent-primary); margin-bottom: 10px;">Navigation</h3>
                            <div class="shortcut-item">Alt+↑ - Previous chat</div>
                            <div class="shortcut-item">Alt+↓ - Next chat</div>
                            <div class="shortcut-item">Alt+← - Focus sidebar</div>
                            <div class="shortcut-item">Alt+→ - Focus messages</div>
                        </div>

                        <div class="shortcut-section" style="margin-top: 20px;">
                            <h3 style="color: var(--accent-primary); margin-bottom: 10px;">Messages</h3>
                            <div class="shortcut-item">Ctrl+Enter - Send message</div>
                            <div class="shortcut-item">Shift+Enter - New line</div>
                            <div class="shortcut-item">Ctrl+L - Clear input</div>
                        </div>

                        <div class="shortcut-section" style="margin-top: 20px;">
                            <h3 style="color: var(--accent-primary); margin-bottom: 10px;">Theme</h3>
                            <div class="shortcut-item">Ctrl+Shift+D - Toggle theme</div>
                            <div class="shortcut-item">Ctrl+Shift+N - Night mode</div>
                            <div class="shortcut-item">Ctrl+Shift+L - Day mode</div>
                        </div>

                        <div class="shortcut-section" style="margin-top: 20px;">
                            <h3 style="color: var(--accent-primary); margin-bottom: 10px;">Custom Instructions</h3>
                            <div class="shortcut-item">Ctrl+1/2/3/4 - Select instruction</div>
                            <div class="shortcut-item">Ctrl+0 - Reset instruction</div>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            // Close on escape
            const closeOnEscape = (e) => {
                if (e.key === 'Escape') {
                    modal.remove();
                    document.removeEventListener('keydown', closeOnEscape);
                }
            };
            document.addEventListener('keydown', closeOnEscape);
        },

        addAccessibilityFeatures() {
            // Add ARIA labels
            const elements = {
                '#messageInput': 'Message input',
                '.send-btn': 'Send message',
                '#newChatBtn': 'Create new chat',
                '#toggleSidebarBtn': 'Toggle sidebar',
                '.chat-list': 'Chat history',
                '.messages-container': 'Messages'
            };

            Object.entries(elements).forEach(([selector, label]) => {
                const el = document.querySelector(selector);
                if (el) {
                    el.setAttribute('aria-label', label);
                }
            });

            // Add skip navigation link
            const skipNav = document.createElement('a');
            skipNav.href = '#messageInput';
            skipNav.className = 'visually-hidden';
            skipNav.textContent = 'Skip to message input';
            skipNav.style.position = 'absolute';
            skipNav.style.top = '-9999px';

            skipNav.addEventListener('focus', () => {
                skipNav.style.top = '10px';
                skipNav.style.left = '10px';
                skipNav.style.zIndex = '9999';
            });

            skipNav.addEventListener('blur', () => {
                skipNav.style.top = '-9999px';
            });

            document.body.insertBefore(skipNav, document.body.firstChild);

            // Announce dynamic content changes
            this.createAnnouncer();
        },

        createAnnouncer() {
            const announcer = document.createElement('div');
            announcer.id = 'aria-announcer';
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            announcer.className = 'visually-hidden';
            document.body.appendChild(announcer);

            // Subscribe to events for announcements
            this.app.events.subscribe('messageReceived', (data) => {
                this.announce('New message received');
            });

            this.app.events.subscribe('chatCreated', () => {
                this.announce('New chat created');
            });

            this.app.events.subscribe('chatDeleted', () => {
                this.announce('Chat deleted');
            });
        },

        announce(message) {
            const announcer = document.getElementById('aria-announcer');
            if (announcer) {
                announcer.textContent = message;
                setTimeout(() => {
                    announcer.textContent = '';
                }, 1000);
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/keyboard', keyboard);
    }
})();