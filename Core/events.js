// Events Module
// Handles all event listeners and custom events

(function() {
    const events = {
        name: 'events',
        listeners: new Map(),
        customEvents: new Map(),

        init(app) {
            console.log('[Events] Initializing event system');
            this.app = app;
            this.setupCoreEvents();
            return this;
        },

        setupCoreEvents() {
            const dom = this.app.getModule('dom');
            if (!dom) {
                console.error('[Events] DOM module not loaded');
                return;
            }

            // Send button
            this.on(dom.elements.sendBtn, 'click', () => {
                console.log('[Events] Send button clicked');
                this.emit('sendMessage');
            });

            // Enter key handling moved to input.js module to avoid conflicts

            // New chat button
            if (dom.elements.newChatBtn) {
                this.on(dom.elements.newChatBtn, 'click', () => {
                    this.emit('newChat');
                });
            }

            // Sidebar toggle
            if (dom.elements.sidebarToggle) {
                this.on(dom.elements.sidebarToggle, 'click', () => {
                    this.emit('toggleSidebar');
                });
            }

            // Attach button
            const attachBtn = document.getElementById('attachBtn');
            if (attachBtn) {
                this.on(attachBtn, 'click', () => {
                    const fileInput = document.getElementById('fileInput');
                    if (fileInput) fileInput.click();
                });
            }

            // File input
            if (dom.elements.fileInput) {
                this.on(dom.elements.fileInput, 'change', (e) => {
                    this.emit('filesSelected', e.target.files);
                });
            }

            // Model select
            if (dom.elements.modelSelect) {
                this.on(dom.elements.modelSelect, 'change', (e) => {
                    this.emit('modelChanged', e.target.value);
                });
            }

            // Select all button
            const selectAllBtn = document.getElementById('selectAllBtn');
            if (selectAllBtn) {
                this.on(selectAllBtn, 'click', () => {
                    this.selectAllMessages();
                });
            }

            // Clear chat button
            const clearChatBtn = document.getElementById('clearChatBtn');
            if (clearChatBtn) {
                this.on(clearChatBtn, 'click', () => {
                    if (confirm('Are you sure you want to clear this chat?')) {
                        this.emit('clearChat');
                    }
                });
            }

            // Export chat button
            const exportChatBtn = document.getElementById('exportChatBtn');
            if (exportChatBtn) {
                this.on(exportChatBtn, 'click', () => {
                    this.emit('exportChat');
                });
            }

            // Bulk delete button
            const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
            if (deleteSelectedBtn) {
                this.on(deleteSelectedBtn, 'click', () => {
                    this.emit('deleteSelectedChats');
                });
            }

            // Bulk export button
            const exportSelectedBtn = document.getElementById('exportSelectedBtn');
            if (exportSelectedBtn) {
                this.on(exportSelectedBtn, 'click', () => {
                    this.emit('exportSelectedChats');
                });
            }

            // Settings button
            const settingsBtn = document.getElementById('settingsBtn');
            if (settingsBtn) {
                this.on(settingsBtn, 'click', () => {
                    this.showSettingsDialog();
                });
            }

            console.log('[Events] Core events setup complete');
        },

        selectAllMessages() {
            const chatArea = document.getElementById('chatArea');
            if (!chatArea) return;

            // Create a range and select all content
            const range = document.createRange();
            range.selectNodeContents(chatArea);

            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);

            // Copy to clipboard
            try {
                document.execCommand('copy');
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess('Messages copied to clipboard');
                }
            } catch (err) {
                console.error('[Events] Failed to copy:', err);
            }
        },

        // Add event listener with duplicate prevention
        on(element, event, handler, options) {
            if (!element) return;

            if (typeof element === 'string') {
                element = document.getElementById(element) || document.querySelector(element);
            }

            if (!element) return;

            // Check for duplicate listeners
            if (this.listeners.has(element)) {
                const existing = this.listeners.get(element);
                if (existing.some(l => l.event === event && l.handler === handler)) {
                    console.warn(`[Events] Duplicate listener prevented for ${event}`);
                    return;
                }
            }

            element.addEventListener(event, handler, options);

            // Track for cleanup
            if (!this.listeners.has(element)) {
                this.listeners.set(element, []);
            }
            this.listeners.get(element).push({ event, handler, options });
        },

        // Remove event listener
        off(element, event, handler) {
            if (!element) return;

            if (typeof element === 'string') {
                element = document.getElementById(element) || document.querySelector(element);
            }

            if (!element) return;

            element.removeEventListener(event, handler);

            // Remove from tracking
            if (this.listeners.has(element)) {
                const listeners = this.listeners.get(element);
                const index = listeners.findIndex(l => l.event === event && l.handler === handler);
                if (index !== -1) {
                    listeners.splice(index, 1);
                }
            }
        },

        // Emit custom event
        emit(eventName, data) {
            console.log(`[Events] Emitting: ${eventName}`, data);

            // Call registered handlers
            if (this.customEvents.has(eventName)) {
                const handlers = this.customEvents.get(eventName);
                handlers.forEach(handler => {
                    try {
                        handler(data);
                    } catch (error) {
                        console.error(`[Events] Error in handler for ${eventName}:`, error);
                    }
                });
            }

            // Also emit as DOM event
            window.dispatchEvent(new CustomEvent(eventName, { detail: data }));
        },

        // Subscribe to custom event
        subscribe(eventName, handler) {
            if (!this.customEvents.has(eventName)) {
                this.customEvents.set(eventName, []);
            }
            this.customEvents.get(eventName).push(handler);

            // Return unsubscribe function
            return () => {
                const handlers = this.customEvents.get(eventName);
                if (handlers) {
                    const index = handlers.indexOf(handler);
                    if (index !== -1) {
                        handlers.splice(index, 1);
                        // Clean up empty event arrays
                        if (handlers.length === 0) {
                            this.customEvents.delete(eventName);
                        }
                    }
                }
            };
        },

        // Alias for emit (for compatibility)
        publish(eventName, data) {
            return this.emit(eventName, data);
        },

        // Show settings dialog
        showSettingsDialog() {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('Settings panel coming soon!');
            }

            // For now, show current configuration
            console.log('[Settings] Current configuration:', {
                apiUrl: this.app.config.get('api.baseUrl'),
                theme: localStorage.getItem('theme_mode') || 'night',
                maxMessages: this.app.config.get('ui.maxMessages')
            });
        },

        // Clean up all listeners
        cleanup() {
            console.log('[Events] Cleaning up event listeners');

            this.listeners.forEach((listeners, element) => {
                listeners.forEach(({ event, handler, options }) => {
                    element.removeEventListener(event, handler, options);
                });
            });

            this.listeners.clear();
            this.customEvents.clear();
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('events', events);
    }

    // Auto-cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (events.cleanup) {
            events.cleanup();
        }
    });
})();