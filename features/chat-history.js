/**
 * Chat History Sidebar Module
 * Manages chat history, pinned chats, titles, and search across all conversations.
 * @module features/chat-history
 */

(function() {
    const chatHistory = {
        name: 'features/chat-history',
        isOpen: false,
        chats: [],
        currentChatId: null,
        searchQuery: '',

        /**
         * Initializes the chat history module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Chat History] Initializing chat history module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Chat History] Required modules not available');
                return this;
            }

            this.loadChats();
            this.createSidebarUI();
            this.setupEventHandlers();
            this.startNewChat(); // Initialize with a new chat

            return this;
        },

        /**
         * Creates the chat history sidebar UI
         */
        createSidebarUI() {
            const sidebar = this.dom.create('div', 'chat-history-sidebar');
            sidebar.id = 'chatHistorySidebar';
            sidebar.setAttribute('role', 'complementary');
            sidebar.setAttribute('aria-label', 'Chat History');

            // Header
            const header = this.dom.create('div', 'sidebar-header');

            const title = this.dom.create('h3', 'sidebar-title');
            title.textContent = 'Chat History';
            header.appendChild(title);

            // Toggle button
            const toggleBtn = this.dom.create('button', 'sidebar-toggle-btn');
            toggleBtn.id = 'sidebarToggleBtn';
            toggleBtn.textContent = '✕';
            toggleBtn.title = 'Close sidebar';
            toggleBtn.type = 'button';
            toggleBtn.setAttribute('aria-label', 'Close chat history sidebar');
            toggleBtn.onclick = () => this.toggleSidebar();
            header.appendChild(toggleBtn);

            sidebar.appendChild(header);

            // Search bar
            const searchBar = this.dom.create('div', 'history-search-bar');

            const searchInput = this.dom.create('input', 'history-search-input');
            searchInput.id = 'historySearchInput';
            searchInput.type = 'text';
            searchInput.placeholder = 'Search all chats...';
            searchInput.setAttribute('aria-label', 'Search chat history');
            searchInput.oninput = (e) => this.filterChats(e.target.value);

            const searchIcon = this.dom.create('span', 'search-icon');
            searchIcon.textContent = '🔍';

            searchBar.appendChild(searchIcon);
            searchBar.appendChild(searchInput);
            sidebar.appendChild(searchBar);

            // New chat button
            const newChatBtn = this.dom.create('button', 'new-chat-btn');
            newChatBtn.id = 'historyNewChatBtn';
            newChatBtn.textContent = '+ New Chat';
            newChatBtn.type = 'button';
            newChatBtn.setAttribute('aria-label', 'Start new chat');
            newChatBtn.onclick = () => this.startNewChat();
            sidebar.appendChild(newChatBtn);

            // Chat list container
            const chatList = this.dom.create('div', 'chat-list');
            chatList.id = 'chatList';
            chatList.setAttribute('role', 'list');
            sidebar.appendChild(chatList);

            // Insert sidebar before main content
            const mainContent = document.querySelector('.container');
            if (mainContent) {
                mainContent.parentNode.insertBefore(sidebar, mainContent);
            }

            // Add toggle button to header
            this.addHeaderToggleButton();
        },

        /**
         * Adds a toggle button to the main header
         */
        addHeaderToggleButton() {
            const headerActions = this.dom.get('headerActions');
            if (!headerActions) return;

            const toggleBtn = this.dom.create('button', 'btn-icon');
            toggleBtn.id = 'chatHistoryToggle';
            toggleBtn.title = 'Chat History (Ctrl+H)';
            toggleBtn.textContent = '📚';
            toggleBtn.type = 'button';
            toggleBtn.setAttribute('aria-label', 'Toggle chat history sidebar');
            toggleBtn.onclick = () => this.toggleSidebar();

            // Insert at the beginning
            headerActions.insertBefore(toggleBtn, headerActions.firstChild);
        },

        /**
         * Sets up event handlers
         */
        setupEventHandlers() {
            // Listen for new messages to auto-save
            this.events.subscribe('messageAdded', (data) => {
                this.autoSaveCurrentChat();
            });

            // Listen for chat cleared
            this.events.subscribe('chatCleared', () => {
                this.autoSaveCurrentChat();
            });

            // Keyboard shortcut Ctrl+H
            document.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'h') {
                    e.preventDefault();
                    this.toggleSidebar();
                }
            });

            // Auto-save every 30 seconds
            setInterval(() => {
                this.autoSaveCurrentChat();
            }, 30000);
        },

        /**
         * Toggles the sidebar visibility
         */
        toggleSidebar() {
            const sidebar = this.dom.get('chatHistorySidebar');
            if (!sidebar) return;

            this.isOpen = !this.isOpen;

            if (this.isOpen) {
                sidebar.classList.add('open');
                // Update chat list
                this.renderChatList();
            } else {
                sidebar.classList.remove('open');
            }
        },

        /**
         * Loads chats from localStorage
         */
        loadChats() {
            try {
                const saved = localStorage.getItem('chatHistory');
                if (saved) {
                    this.chats = JSON.parse(saved);
                    console.log(`[Chat History] Loaded ${this.chats.length} chats`);
                } else {
                    this.chats = [];
                }
            } catch (error) {
                console.error('[Chat History] Error loading chats:', error);
                this.chats = [];
            }
        },

        /**
         * Saves chats to localStorage
         */
        saveChats() {
            try {
                localStorage.setItem('chatHistory', JSON.stringify(this.chats));
                console.log(`[Chat History] Saved ${this.chats.length} chats`);
            } catch (error) {
                console.error('[Chat History] Error saving chats:', error);
            }
        },

        /**
         * Starts a new chat
         */
        startNewChat() {
            // Save current chat first
            this.autoSaveCurrentChat();

            // Create new chat
            const newChat = {
                id: Date.now().toString(),
                title: this.generateChatTitle([]),
                messages: [],
                isPinned: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            this.chats.unshift(newChat);
            this.currentChatId = newChat.id;

            // Clear current chat display
            const messagesModule = this.app.getModule('ui/messages');
            if (messagesModule) {
                messagesModule.clearMessages();
            }

            this.saveChats();
            this.renderChatList();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess('Started new chat');
            }

            console.log('[Chat History] Started new chat:', newChat.id);
        },

        /**
         * Auto-saves the current chat
         */
        autoSaveCurrentChat() {
            if (!this.currentChatId) return;

            const messagesModule = this.app.getModule('ui/messages');
            if (!messagesModule) return;

            const messages = messagesModule.getMessages();
            const currentChat = this.chats.find(c => c.id === this.currentChatId);

            if (currentChat) {
                currentChat.messages = messages;
                currentChat.updatedAt = new Date().toISOString();
                currentChat.title = this.generateChatTitle(messages);
                this.saveChats();
                this.renderChatList();
            }
        },

        /**
         * Generates a chat title from messages
         * @param {Array} messages - The chat messages
         * @returns {string} Generated title
         */
        generateChatTitle(messages) {
            if (messages.length === 0) {
                return 'New Chat';
            }

            // Get first user message
            const firstUserMessage = messages.find(m => m.type === 'user');
            if (firstUserMessage) {
                let title = firstUserMessage.content.substring(0, 50);
                if (firstUserMessage.content.length > 50) {
                    title += '...';
                }
                return title;
            }

            return `Chat ${new Date().toLocaleDateString()}`;
        },

        /**
         * Renders the chat list
         */
        renderChatList() {
            const chatList = this.dom.get('chatList');
            if (!chatList) return;

            chatList.innerHTML = '';

            // Filter chats based on search
            let filteredChats = this.chats;
            if (this.searchQuery) {
                const query = this.searchQuery.toLowerCase();
                filteredChats = this.chats.filter(chat => {
                    const titleMatch = chat.title.toLowerCase().includes(query);
                    const messageMatch = chat.messages.some(m =>
                        m.content.toLowerCase().includes(query)
                    );
                    return titleMatch || messageMatch;
                });
            }

            // Separate pinned and regular chats
            const pinnedChats = filteredChats.filter(c => c.isPinned);
            const regularChats = filteredChats.filter(c => !c.isPinned);

            // Render pinned chats
            if (pinnedChats.length > 0) {
                const pinnedHeader = this.dom.create('div', 'chat-group-header');
                pinnedHeader.textContent = '📌 Pinned';
                chatList.appendChild(pinnedHeader);

                pinnedChats.forEach(chat => {
                    const chatItem = this.createChatItem(chat);
                    chatList.appendChild(chatItem);
                });
            }

            // Render regular chats
            if (regularChats.length > 0) {
                if (pinnedChats.length > 0) {
                    const recentHeader = this.dom.create('div', 'chat-group-header');
                    recentHeader.textContent = '💬 Recent';
                    chatList.appendChild(recentHeader);
                }

                regularChats.forEach(chat => {
                    const chatItem = this.createChatItem(chat);
                    chatList.appendChild(chatItem);
                });
            }

            // Empty state
            if (filteredChats.length === 0) {
                const emptyState = this.dom.create('div', 'chat-list-empty');
                emptyState.textContent = this.searchQuery
                    ? 'No chats found'
                    : 'No chat history yet';
                chatList.appendChild(emptyState);
            }
        },

        /**
         * Creates a chat list item
         * @param {Object} chat - The chat object
         * @returns {HTMLElement} The chat item element
         */
        createChatItem(chat) {
            const item = this.dom.create('div', 'chat-item');
            item.dataset.chatId = chat.id;
            item.setAttribute('role', 'listitem');

            // Add active class if current chat
            if (chat.id === this.currentChatId) {
                item.classList.add('active');
            }

            // Chat info container
            const infoContainer = this.dom.create('div', 'chat-info');
            infoContainer.onclick = () => this.loadChat(chat.id);

            // Title
            const title = this.dom.create('div', 'chat-title');
            title.textContent = chat.title;
            title.setAttribute('title', chat.title);
            infoContainer.appendChild(title);

            // Metadata
            const metadata = this.dom.create('div', 'chat-metadata');

            const messageCount = this.dom.create('span', 'message-count');
            messageCount.textContent = `${chat.messages.length} messages`;
            metadata.appendChild(messageCount);

            const timestamp = this.dom.create('span', 'chat-timestamp');
            const date = new Date(chat.updatedAt);
            timestamp.textContent = this.formatRelativeTime(date);
            timestamp.title = date.toLocaleString();
            metadata.appendChild(timestamp);

            infoContainer.appendChild(metadata);
            item.appendChild(infoContainer);

            // Actions
            const actions = this.dom.create('div', 'chat-actions');

            // Pin button
            const pinBtn = this.dom.create('button', 'chat-action-btn');
            pinBtn.textContent = chat.isPinned ? '📌' : '📍';
            pinBtn.title = chat.isPinned ? 'Unpin chat' : 'Pin chat';
            pinBtn.type = 'button';
            pinBtn.setAttribute('aria-label', chat.isPinned ? 'Unpin chat' : 'Pin chat');
            pinBtn.onclick = (e) => {
                e.stopPropagation();
                this.togglePin(chat.id);
            };
            actions.appendChild(pinBtn);

            // Rename button
            const renameBtn = this.dom.create('button', 'chat-action-btn');
            renameBtn.textContent = '✏️';
            renameBtn.title = 'Rename chat';
            renameBtn.type = 'button';
            renameBtn.setAttribute('aria-label', 'Rename chat');
            renameBtn.onclick = (e) => {
                e.stopPropagation();
                this.renameChat(chat.id);
            };
            actions.appendChild(renameBtn);

            // Delete button
            const deleteBtn = this.dom.create('button', 'chat-action-btn delete');
            deleteBtn.textContent = '🗑️';
            deleteBtn.title = 'Delete chat';
            deleteBtn.type = 'button';
            deleteBtn.setAttribute('aria-label', 'Delete chat');
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deleteChat(chat.id);
            };
            actions.appendChild(deleteBtn);

            item.appendChild(actions);
            return item;
        },

        /**
         * Loads a chat by ID
         * @param {string} chatId - The chat ID
         */
        loadChat(chatId) {
            console.log('[Chat History] Loading chat:', chatId);

            // Save current chat first
            this.autoSaveCurrentChat();

            const chat = this.chats.find(c => c.id === chatId);
            if (!chat) {
                console.error('[Chat History] Chat not found:', chatId);
                return;
            }

            this.currentChatId = chatId;

            // Clear current messages
            const messagesModule = this.app.getModule('ui/messages');
            if (messagesModule) {
                messagesModule.clearMessages();

                // Load chat messages
                chat.messages.forEach(msg => {
                    messagesModule.addMessage(msg.content, msg.type, msg.attachments);
                });
            }

            // Update active state
            this.renderChatList();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(`Loaded: ${chat.title}`);
            }
        },

        /**
         * Toggles chat pin status
         * @param {string} chatId - The chat ID
         */
        togglePin(chatId) {
            const chat = this.chats.find(c => c.id === chatId);
            if (!chat) return;

            chat.isPinned = !chat.isPinned;
            this.saveChats();
            this.renderChatList();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(
                    chat.isPinned ? 'Chat pinned' : 'Chat unpinned'
                );
            }
        },

        /**
         * Renames a chat
         * @param {string} chatId - The chat ID
         */
        renameChat(chatId) {
            const chat = this.chats.find(c => c.id === chatId);
            if (!chat) return;

            const newTitle = prompt('Enter new chat title:', chat.title);
            if (newTitle && newTitle.trim() && newTitle !== chat.title) {
                chat.title = newTitle.trim();
                this.saveChats();
                this.renderChatList();

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess('Chat renamed');
                }
            }
        },

        /**
         * Deletes a chat
         * @param {string} chatId - The chat ID
         */
        deleteChat(chatId) {
            const chat = this.chats.find(c => c.id === chatId);
            if (!chat) return;

            if (!confirm(`Delete "${chat.title}"?`)) return;

            const index = this.chats.findIndex(c => c.id === chatId);
            if (index > -1) {
                this.chats.splice(index, 1);
            }

            // If deleting current chat, start new chat
            if (chatId === this.currentChatId) {
                this.startNewChat();
            } else {
                this.saveChats();
                this.renderChatList();
            }

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess('Chat deleted');
            }
        },

        /**
         * Filters chats by search query
         * @param {string} query - The search query
         */
        filterChats(query) {
            this.searchQuery = query.trim();
            this.renderChatList();
        },

        /**
         * Formats a date as relative time
         * @param {Date} date - The date to format
         * @returns {string} Relative time string
         */
        formatRelativeTime(date) {
            const now = new Date();
            const diff = now - date;
            const seconds = Math.floor(diff / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);

            if (seconds < 60) return 'Just now';
            if (minutes < 60) return `${minutes}m ago`;
            if (hours < 24) return `${hours}h ago`;
            if (days < 7) return `${days}d ago`;

            return date.toLocaleDateString();
        },

        /**
         * Gets all chats
         * @returns {Array} All chats
         */
        getAllChats() {
            return this.chats;
        },

        /**
         * Gets current chat
         * @returns {Object|null} Current chat
         */
        getCurrentChat() {
            return this.chats.find(c => c.id === this.currentChatId);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/chat-history', chatHistory);
    }
})();
