// Sidebar UI Module
// Handles sidebar functionality and chat management

(function() {
    const sidebar = {
        name: 'ui/sidebar',
        cleanupFunctions: [],
        eventSubscriptions: [],
        loadingTimeout: null,

        init(app) {
            console.log('[Sidebar] Initializing sidebar');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');
            this.cleanup = app.getModule('cleanup');
            this.setupEventHandlers();
            this.loadModels();

            // Initialize chat list and ensure at least one chat exists
            if (this.cleanup) {
                this.loadingTimeout = this.cleanup.setTimeout(() => {
                    const chats = this.getAllChats();
                    if (chats.length === 0) {
                        const chat = this.app.getModule('features/chat');
                    if (chat) chat.createNewChat();
                    } else {
                        this.updateChatList();
                    }
                }, 100);
            } else {
                this.loadingTimeout = setTimeout(() => {
                    const chats = this.getAllChats();
                    if (chats.length === 0) {
                        const chat = this.app.getModule('features/chat');
                    if (chat) chat.createNewChat();
                    } else {
                        this.updateChatList();
                    }
                }, 100);
            }

            return this;
        },

        setupEventHandlers() {
            // Store subscriptions for cleanup
            
            // Toggle sidebar
            const toggleSub = this.events.subscribe('toggleSidebar', () => {
                this.toggleSidebar();
            });
            this.eventSubscriptions.push(() => this.events.unsubscribe('toggleSidebar', toggleSub));

            // Model change
            const modelSub = this.events.subscribe('modelChanged', (model) => {
                this.updateCurrentModel(model);
            });
            this.eventSubscriptions.push(() => this.events.unsubscribe('modelChanged', modelSub));

            // Delete selected chats
            const deleteSub = this.events.subscribe('deleteSelectedChats', () => {
                this.deleteSelectedChats();
            });
            this.eventSubscriptions.push(() => this.events.unsubscribe('deleteSelectedChats', deleteSub));

            // Export current chat (from header button)
            const exportSub = this.events.subscribe('exportChat', () => {
                if (this.app.state.currentChatId) {
                    this.exportChat(this.app.state.currentChatId);
                }
            });
            this.eventSubscriptions.push(() => this.events.unsubscribe('exportChat', exportSub));

            // Clear current chat
            const clearSub = this.events.subscribe('clearChat', () => {
                const messages = this.app.getModule('ui/messages');
                if (messages) {
                    messages.clearMessages();
                }
                // Save cleared state
                if (this.app.state.currentChatId) {
                    const chat = this.storage.get(this.app.state.currentChatId);
                    if (chat) {
                        chat.messages = [];
                        this.storage.set(this.app.state.currentChatId, chat);
                    }
                }
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo('Chat cleared');
                }
            });
            this.eventSubscriptions.push(() => this.events.unsubscribe('clearChat', clearSub));

            // Setup chat management buttons
            this.setupChatManagementButtons();
        },

        setupChatManagementButtons() {
            // Select all chats button
            const selectAllBtn = this.dom.get('selectAllChatsBtn');
            if (selectAllBtn) {
                const selectAllHandler = () => this.toggleSelectAll();
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(selectAllBtn, 'click', selectAllHandler)
                    );
                } else {
                    selectAllBtn.addEventListener('click', selectAllHandler);
                }
            }

            // Export selected chats button
            const exportSelectedBtn = this.dom.get('exportSelectedChatsBtn');
            if (exportSelectedBtn) {
                const exportHandler = () => this.exportSelectedChats();
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(exportSelectedBtn, 'click', exportHandler)
                    );
                } else {
                    exportSelectedBtn.addEventListener('click', exportHandler);
                }
            }

            // Delete selected chats button
            const deleteSelectedBtn = this.dom.get('deleteSelectedChatsBtn');
            if (deleteSelectedBtn) {
                const deleteHandler = () => this.deleteSelectedChats();
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(deleteSelectedBtn, 'click', deleteHandler)
                    );
                } else {
                    deleteSelectedBtn.addEventListener('click', deleteHandler);
                }
            }
        },

        async loadModels() {
            const api = this.app.getModule('services/api');
            const modelSelect = this.dom.get('modelSelect');

            if (!api || !modelSelect) return;

            try {
                const models = await api.getModels();

                // Clear existing options
                modelSelect.innerHTML = '<option value="demo">Demo Model</option>';

                // Add available models
                models.forEach(model => {
                    const option = document.createElement('option');
                    option.value = model.name;
                    option.textContent = `${model.name} (${(model.details && model.details.parameter_size) || 'Unknown size'})`;
                    modelSelect.appendChild(option);
                });

                // Set default model if available
                if (models.length > 0) {
                    // Prefer gemma:2b if available
                    const gemmaModel = models.find(m => m.name === 'gemma:2b');
                    if (gemmaModel) {
                        modelSelect.value = 'gemma:2b';
                    } else {
                        modelSelect.value = models[0].name;
                    }
                }

                console.log(`[Sidebar] Loaded ${models.length} models`);
            } catch (error) {
                console.error('[Sidebar] Error loading models:', error);
            }
        },

        toggleSidebar() {
            const sidebar = this.dom.get('sidebar');
            const mainLayout = document.querySelector('.main-layout');
            const toggleBtn = this.dom.get('sidebarToggle');

            if (sidebar) {
                sidebar.classList.toggle('hidden');

                // Also toggle a class on main layout for proper expansion
                if (mainLayout) {
                    mainLayout.classList.toggle('sidebar-hidden');
                }

                // Update toggle button icon
                if (toggleBtn) {
                    if (sidebar.classList.contains('hidden')) {
                        toggleBtn.innerHTML = '☰';
                        toggleBtn.setAttribute('aria-expanded', 'false');
                    } else {
                        toggleBtn.innerHTML = '✕';
                        toggleBtn.setAttribute('aria-expanded', 'true');
                    }
                }
            }
        },

        // createNewChat() is now handled by features/chat.js to prevent duplicates
        // The chat module will call sidebar.updateChatList() when needed
        createNewChat() {
            console.log('[Sidebar] Delegating to chat module');
            // Delegate to the chat module to avoid duplicates
            const chat = this.app.getModule('features/chat');
            if (chat) {
                return chat.createNewChat();
            }
        },

        updateChatList() {
            const chatList = this.dom.get('chatList');
            if (!chatList) return;

            // Get all chats from storage
            const chats = this.getAllChats();

            // Clear list
            this.dom.clear(chatList);

            // Add chat items
            chats.forEach(chat => {
                const chatItem = this.createChatItem(chat);
                chatList.appendChild(chatItem);
            });

            // Update select all button after rendering chat list
            this.updateSelectAllButton();
        },

        getAllChats() {
            const chats = [];
            const keys = Object.keys(localStorage);

            keys.forEach(key => {
                if (key.startsWith(this.storage.prefix + 'chat_')) {
                    const chat = this.storage.get(key.replace(this.storage.prefix, ''));
                    if (chat) chats.push(chat);
                }
            });

            // Sort by creation date
            return chats.sort((a, b) => b.createdAt - a.createdAt);
        },

        createChatItem(chat) {
            const item = this.dom.create('div', 'chat-item');

            // Checkbox button styled like select all
            const checkbox = this.dom.create('button', 'chat-checkbox btn-icon');
            checkbox.dataset.chatId = chat.id;

            // Check if this chat is selected
            const isSelected = this.app.state.selectedChats && this.app.state.selectedChats.has(chat.id);
            checkbox.innerHTML = isSelected ? '◉' : '○';
            if (isSelected) {
                checkbox.classList.add('checked');
            }

            const checkboxHandler = (e) => {
                e.stopPropagation();
                this.toggleChatSelection(chat.id);
            };
            
            if (this.cleanup) {
                this.cleanup.addEventListener(checkbox, 'click', checkboxHandler);
            } else {
                checkbox.addEventListener('click', checkboxHandler);
            }

            // Chat info container
            const chatInfo = this.dom.create('div', 'chat-info');

            const title = this.dom.create('div', 'chat-title');
            title.textContent = chat.title || 'Untitled Chat';

            const time = this.dom.create('div', 'chat-time');
            time.textContent = new Date(chat.createdAt).toLocaleDateString();

            chatInfo.appendChild(title);
            chatInfo.appendChild(time);

            item.appendChild(checkbox);
            item.appendChild(chatInfo);

            // Click handler for loading chat
            const loadChatHandler = () => this.loadChat(chat.id);
            if (this.cleanup) {
                this.cleanup.addEventListener(chatInfo, 'click', loadChatHandler);
            } else {
                chatInfo.addEventListener('click', loadChatHandler);
            }

            // Active state
            if (chat.id === this.app.state.currentChatId) {
                item.classList.add('active');
            }

            return item;
        },

        toggleChatSelection(chatId) {
            if (!this.app.state.selectedChats) {
                this.app.state.selectedChats = new Set();
            }

            const checkbox = document.querySelector(`.chat-checkbox[data-chat-id="${chatId}"]`);

            if (this.app.state.selectedChats.has(chatId)) {
                this.app.state.selectedChats.delete(chatId);
                if (checkbox) {
                    checkbox.innerHTML = '○';
                    checkbox.classList.remove('checked');
                }
            } else {
                this.app.state.selectedChats.add(chatId);
                if (checkbox) {
                    checkbox.innerHTML = '◉';
                    checkbox.classList.add('checked');
                }
            }

            this.updateBulkActions();
            this.updateSelectAllButton();
        },

        updateBulkActions() {
            // Buttons are always visible now, no need to show/hide
            // Just update the select all button state
            this.updateSelectAllButton();
        },

        updateSelectAllButton() {
            const selectAllBtn = this.dom.get('selectAllChatsBtn');
            if (!selectAllBtn) return;

            const selected = this.app.state.selectedChats || new Set();
            const allChats = this.getAllChats();

            if (selected.size === allChats.length && allChats.length > 0) {
                // All selected - show checked
                selectAllBtn.innerHTML = '◉';
                selectAllBtn.title = 'Deselect all';
                selectAllBtn.classList.add('checked');
            } else {
                // Not all selected - show unchecked
                selectAllBtn.innerHTML = '○';
                selectAllBtn.title = 'Select all';
                selectAllBtn.classList.remove('checked');
            }
        },

        toggleSelectAll() {
            const allChats = this.getAllChats();
            const selected = this.app.state.selectedChats || new Set();

            if (selected.size === allChats.length && allChats.length > 0) {
                // Deselect all
                this.app.state.selectedChats = new Set();
            } else {
                // Select all
                this.app.state.selectedChats = new Set(allChats.map(chat => chat.id));
            }

            // Update checkboxes
            document.querySelectorAll('.chat-checkbox').forEach(checkbox => {
                const isSelected = this.app.state.selectedChats.has(checkbox.dataset.chatId);
                checkbox.innerHTML = isSelected ? '◉' : '○';
                if (isSelected) {
                    checkbox.classList.add('checked');
                } else {
                    checkbox.classList.remove('checked');
                }
            });

            this.updateBulkActions();
        },

        clearAllChats() {
            if (!confirm('Are you sure you want to delete ALL chats? This cannot be undone.')) return;

            const allChats = this.getAllChats();

            allChats.forEach(chat => {
                this.storage.remove(chat.id);
            });

            // Create a new chat via chat module
            const chat = this.app.getModule('features/chat');
            if (chat) chat.createNewChat();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo(`Deleted ${allChats.length} chats`);
            }
        },

        deleteChat(chatId) {
            // Check if this is the only chat
            const allChats = this.getAllChats();
            if (allChats.length <= 1) {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showWarning('Cannot delete the last chat');
                }
                return;
            }

            if (!confirm('Are you sure you want to delete this chat?')) return;

            // Remove from storage (chatId already includes 'chat_' prefix)
            this.storage.remove(chatId);

            // If it's the current chat, load another one
            if (chatId === this.app.state.currentChatId) {
                const remainingChats = this.getAllChats();
                if (remainingChats.length > 0) {
                    this.loadChat(remainingChats[0].id);
                } else {
                    // This shouldn't happen due to the check above, but just in case
                    const chat = this.app.getModule('features/chat');
                if (chat) chat.createNewChat();
                }
            } else {
                this.updateChatList();
            }

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('Chat deleted');
            }
        },

        exportChat(chatId) {
            // chatId already includes 'chat_' prefix
            const chat = this.storage.get(chatId);
            if (!chat) return;

            const exportData = {
                title: chat.title || 'Untitled Chat',
                createdAt: new Date(chat.createdAt).toISOString(),
                messages: chat.messages || []
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `chat_${chat.title || 'export'}_${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess('Chat exported');
            }
        },

        deleteSelectedChats() {
            const selected = this.app.state.selectedChats || new Set();
            if (selected.size === 0) {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showWarning('Please select chats to delete');
                }
                return;
            }

            const allChats = this.getAllChats();
            const numToDelete = selected.size;

            // Don't delete if it would delete all chats
            if (selected.size >= allChats.length) {
                if (!confirm('This will delete all chats. A new chat will be created. Continue?')) return;

                // Delete all and create new
                selected.forEach(chatId => {
                    this.storage.remove(chatId);
                });

                this.app.state.selectedChats.clear();
                const chat = this.app.getModule('features/chat');
                if (chat) chat.createNewChat();
                this.updateBulkActions();

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo(`Cleared ${numToDelete} chat(s)`);
                }
                return;
            }

            if (!confirm(`Delete ${selected.size} selected chat(s)?`)) return;

            // Check if current chat is being deleted
            const currentChatDeleted = selected.has(this.app.state.currentChatId);

            selected.forEach(chatId => {
                // chatId already includes 'chat_' prefix
                this.storage.remove(chatId);
            });

            // If current chat was deleted, switch to another
            if (currentChatDeleted) {
                const remainingChats = this.getAllChats();
                if (remainingChats.length > 0) {
                    this.loadChat(remainingChats[0].id);
                } else {
                    const chat = this.app.getModule('features/chat');
                if (chat) chat.createNewChat();
                }
            }

            this.app.state.selectedChats.clear();
            this.updateChatList();
            this.updateBulkActions();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo(`${numToDelete} chat(s) deleted`);
            }
        },

        exportSelectedChats() {
            const selected = this.app.state.selectedChats || new Set();
            if (selected.size === 0) {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showWarning('Please select chats to export');
                }
                return;
            }

            const allChats = [];
            selected.forEach(chatId => {
                const chat = this.storage.get(chatId);
                if (chat) {
                    allChats.push({
                        title: chat.title || 'Untitled Chat',
                        createdAt: new Date(chat.createdAt).toISOString(),
                        messages: chat.messages || []
                    });
                }
            });

            if (allChats.length === 0) return;

            const exportData = {
                exportDate: new Date().toISOString(),
                chatCount: allChats.length,
                chats: allChats
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `chats_export_${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);

            // Clear selection after export
            this.app.state.selectedChats.clear();
            document.querySelectorAll('.chat-checkbox').forEach(checkbox => {
                checkbox.innerHTML = '○';
                checkbox.classList.remove('checked');
            });
            this.updateBulkActions();

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(`Exported ${allChats.length} chat(s)`);
            }
        },

        loadChat(chatId) {
            console.log('[Sidebar] Loading chat:', chatId);

            // chatId already includes 'chat_' prefix
            const chat = this.storage.get(chatId);
            if (!chat) return;

            // Update current chat
            this.app.state.currentChatId = chatId;

            // Load messages
            const messages = this.app.getModule('ui/messages');
            if (messages) {
                messages.clearMessages();
                if (chat.messages) {
                    chat.messages.forEach(msg => {
                        messages.addMessage(msg.content, msg.type);
                    });
                }
            }

            // Update UI
            this.updateChatList();
        },

        updateCurrentModel(model) {
            console.log('[Sidebar] Model changed to:', model);
            this.app.state.currentModel = model;
        },
        
        // Cleanup method for proper resource disposal
        cleanup() {
            console.log('[Sidebar] Cleaning up sidebar resources');
            
            // Clear timeout
            if (this.loadingTimeout) {
                clearTimeout(this.loadingTimeout);
                this.loadingTimeout = null;
            }
            
            // Unsubscribe from all events
            this.eventSubscriptions.forEach(unsubscribe => {
                if (typeof unsubscribe === 'function') {
                    try {
                        unsubscribe();
                    } catch (e) {
                        console.warn('[Sidebar] Error unsubscribing from event:', e);
                    }
                }
            });
            this.eventSubscriptions = [];
            
            // Run cleanup functions from cleanup manager
            this.cleanupFunctions.forEach(cleanupFn => {
                if (typeof cleanupFn === 'function') {
                    try {
                        cleanupFn();
                    } catch (e) {
                        console.warn('[Sidebar] Error in cleanup function:', e);
                    }
                }
            });
            this.cleanupFunctions = [];
            
            // Clear state
            if (this.app.state) {
                this.app.state.selectedChats = new Set();
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('ui/sidebar', sidebar);
    }
})();