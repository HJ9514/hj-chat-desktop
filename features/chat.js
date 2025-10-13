// Chat Feature Module
// Manages chat sessions and history using ChatRepository

(function() {
    const chat = {
        name: 'features/chat',

        currentChat: null,
        chats: [],

        init(app) {
            console.log('[Chat] Initializing chat module');
            this.app = app;
            this.repository = app.getModule('core/chat-repository');
            this.events = app.getModule('events');
            this.dom = app.getModule('dom');
            
            if (!this.repository) {
                console.error('[Chat] ChatRepository not available');
                return this;
            }
            
            this.setupEventHandlers();
            this.initializeChats();

            return this;
        },
        
        async initializeChats() {
            // Load chats using repository
            await this.loadChats();
            
            // Create initial chat if none exists
            if (this.chats.length === 0) {
                await this.createNewChat();
            } else {
                await this.loadChat(this.chats[0].id);
            }
        },

        setupEventHandlers() {
            // Subscribe to new chat event
            this.events.subscribe('newChat', () => {
                this.createNewChat();
            });

            // Subscribe to message sent
            this.events.subscribe('messageSent', (data) => {
                this.addMessageToHistory(data.message, data.type, data.attachments);
            });

            // Subscribe to clear chat event
            this.events.subscribe('clearChat', () => {
                this.clearCurrentChat();
            });
            
            // Subscribe to repository events
            this.events.subscribe('chatCreated', (data) => {
                this.onChatCreated(data.chat);
            });
            
            this.events.subscribe('chatUpdated', (data) => {
                this.onChatUpdated(data.chat);
            });
            
            this.events.subscribe('chatDeleted', (data) => {
                this.onChatDeleted(data.chatId);
            });
        },

        async loadChats() {
            try {
                this.chats = await this.repository.getAllChats();
                console.log(`[Chat] Loaded ${this.chats.length} chats`);
            } catch (error) {
                console.error('[Chat] Error loading chats:', error);
                this.chats = [];
            }
        },

        async createNewChat(options = {}) {
            try {
                const newChat = await this.repository.createChat({
                    title: options.title || 'New Chat',
                    metadata: {
                        model: this.app.state?.currentModel || null,
                        ...options.metadata
                    }
                });

                this.currentChat = newChat;
                this.app.state.currentChatId = newChat.id;

                // Clear message area
                const messages = this.app.getModule('ui/messages');
                if (messages) {
                    messages.clearMessages();
                }

                console.log('[Chat] Created new chat:', newChat.id);
                return newChat;
            } catch (error) {
                console.error('[Chat] Error creating new chat:', error);
                return null;
            }
        },

        async loadChat(chatId) {
            try {
                const chat = await this.repository.getChat(chatId);
                if (!chat) {
                    console.error('[Chat] Chat not found:', chatId);
                    return false;
                }

                this.currentChat = chat;
                this.app.state.currentChatId = chatId;

                // Load messages into UI
                const messages = this.app.getModule('ui/messages');
                if (messages) {
                    messages.clearMessages();
                    if (chat.messages && chat.messages.length > 0) {
                        for (const msg of chat.messages) {
                            messages.addMessage(msg.content, msg.type, msg.attachments);
                        }
                    }
                }

                console.log('[Chat] Loaded chat:', chatId);
                return true;
            } catch (error) {
                console.error('[Chat] Error loading chat:', error);
                return false;
            }
        },

        async addMessageToHistory(content, type, attachments = []) {
            if (!this.currentChat) {
                await this.createNewChat();
            }

            try {
                const message = await this.repository.addMessage(this.currentChat.id, {
                    content,
                    type,
                    attachments,
                    metadata: {
                        model: this.app.state?.currentModel || null
                    }
                });

                // Refresh current chat from repository
                this.currentChat = await this.repository.getChat(this.currentChat.id);

                return message;
            } catch (error) {
                console.error('[Chat] Error adding message to history:', error);
                return null;
            }
        },

        async deleteChat(chatId) {
            try {
                await this.repository.deleteChat(chatId);
                
                // Remove from local list
                this.chats = this.chats.filter(chat => chat.id !== chatId);

                // If deleting current chat, load another or create new
                if (this.currentChat && this.currentChat.id === chatId) {
                    if (this.chats.length > 0) {
                        await this.loadChat(this.chats[0].id);
                    } else {
                        await this.createNewChat();
                    }
                }

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo('Chat deleted');
                }
                
                return true;
            } catch (error) {
                console.error('[Chat] Error deleting chat:', error);
                return false;
            }
        },

        async clearCurrentChat() {
            if (!this.currentChat) return;

            try {
                // Update chat with empty messages
                await this.repository.updateChat(this.currentChat.id, {
                    messages: [],
                    metadata: {
                        ...this.currentChat.metadata,
                        messageCount: 0
                    }
                });

                // Refresh current chat
                this.currentChat = await this.repository.getChat(this.currentChat.id);

                const messages = this.app.getModule('ui/messages');
                if (messages) {
                    messages.clearMessages();
                }

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo('Chat cleared');
                }
                
                return true;
            } catch (error) {
                console.error('[Chat] Error clearing chat:', error);
                return false;
            }
        },

        async exportChat(chatId) {
            try {
                const exportData = await this.repository.exportChat(chatId || this.currentChat?.id);
                if (!exportData) {
                    console.error('[Chat] No chat data to export');
                    return;
                }

                const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `chat_${exportData.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess('Chat exported');
                }
                
                return true;
            } catch (error) {
                console.error('[Chat] Error exporting chat:', error);
                return false;
            }
        },

        async importChat(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    try {
                        const data = JSON.parse(e.target.result);
                        const importedChat = await this.repository.importChat(data);
                        
                        if (importedChat) {
                            // Refresh chat list
                            await this.loadChats();
                            
                            // Load the imported chat
                            await this.loadChat(importedChat.id);

                            const notifications = this.app.getModule('ui/notifications');
                            if (notifications) {
                                notifications.showSuccess('Chat imported successfully');
                            }
                            
                            resolve(importedChat);
                        } else {
                            throw new Error('Failed to import chat');
                        }
                    } catch (error) {
                        console.error('[Chat] Import error:', error);
                        const notifications = this.app.getModule('ui/notifications');
                        if (notifications) {
                            notifications.showError('Failed to import chat: ' + error.message);
                        }
                        reject(error);
                    }
                };
                reader.readAsText(file);
            });
        },

        async searchChats(query, options = {}) {
            try {
                return await this.repository.searchChats(query, {
                    searchMessages: true,
                    limit: 50,
                    ...options
                });
            } catch (error) {
                console.error('[Chat] Error searching chats:', error);
                return [];
            }
        },

        async getStats() {
            try {
                return await this.repository.getStatistics();
            } catch (error) {
                console.error('[Chat] Error getting statistics:', error);
                return {
                    totalChats: 0,
                    totalMessages: 0,
                    oldestChat: null,
                    newestChat: null,
                    averageMessagesPerChat: 0,
                    cacheSize: 0,
                    pendingOperations: 0
                };
            }
        },
        
        // === EVENT HANDLERS ===
        
        onChatCreated(chat) {
            // Add to local list if not already present
            if (!this.chats.find(c => c.id === chat.id)) {
                this.chats.unshift(chat);
            }
            
            // Update sidebar
            const sidebar = this.app.getModule('ui/sidebar');
            if (sidebar && sidebar.updateChatList) {
                sidebar.updateChatList();
            }
        },
        
        onChatUpdated(chat) {
            // Update local list
            const index = this.chats.findIndex(c => c.id === chat.id);
            if (index !== -1) {
                this.chats[index] = chat;
            }
            
            // Update current chat if it's the one that was updated
            if (this.currentChat && this.currentChat.id === chat.id) {
                this.currentChat = chat;
            }
            
            // Update sidebar
            const sidebar = this.app.getModule('ui/sidebar');
            if (sidebar && sidebar.updateChatList) {
                sidebar.updateChatList();
            }
        },
        
        onChatDeleted(chatId) {
            // Remove from local list
            this.chats = this.chats.filter(c => c.id !== chatId);
            
            // Update sidebar
            const sidebar = this.app.getModule('ui/sidebar');
            if (sidebar && sidebar.updateChatList) {
                sidebar.updateChatList();
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/chat', chat);
    }
})();