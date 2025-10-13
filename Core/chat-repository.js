// Chat Repository Module
// Centralized chat operations and data management

(function() {
    const chatRepository = {
        name: 'core/chat-repository',

        init(app) {
            console.log('[ChatRepository] Initializing chat repository');
            this.app = app;
            this.storage = app.getModule('storage');
            this.events = app.getModule('events');
            
            this.chatCache = new Map();
            this.pendingOperations = new Map();
            this.batchOperations = [];
            this.batchTimeout = null;
            
            this.setupBatchProcessing();
            this.setupEventHandlers();
            
            return this;
        },

        setupEventHandlers() {
            // Listen for storage events
            this.events.subscribe('storageUpdated', (data) => {
                if (data.key.startsWith('chat_')) {
                    this.invalidateCache(data.key);
                }
            });

            // Listen for cleanup events
            this.events.subscribe('cleanup', () => {
                this.cleanup();
            });
        },

        setupBatchProcessing() {
            // Process batch operations every 100ms to reduce storage operations
            this.batchInterval = setInterval(() => {
                this.processBatchOperations();
            }, 100);
        },

        // === CORE CHAT OPERATIONS ===

        async createChat(options = {}) {
            const chatId = options.id || `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            const chat = {
                id: chatId,
                title: options.title || 'New Chat',
                messages: options.messages || [],
                createdAt: options.createdAt || Date.now(),
                lastModified: Date.now(),
                metadata: {
                    model: options.model || null,
                    totalTokens: 0,
                    messageCount: 0,
                    ...options.metadata
                }
            };

            // Add to cache
            this.chatCache.set(chatId, chat);

            // Queue for batch save
            this.queueBatchOperation('save', chatId, chat);

            console.log(`[ChatRepository] Created chat: ${chatId}`);
            this.events.publish('chatCreated', { chat });

            return chat;
        },

        async getChat(chatId) {
            // Check cache first
            if (this.chatCache.has(chatId)) {
                const chat = this.chatCache.get(chatId);
                chat.lastAccessed = Date.now();
                return chat;
            }

            // Load from storage
            try {
                const chat = await this.storage.get(chatId);
                if (chat) {
                    chat.lastAccessed = Date.now();
                    this.chatCache.set(chatId, chat);
                    return chat;
                }
            } catch (error) {
                console.error(`[ChatRepository] Error loading chat ${chatId}:`, error);
            }

            return null;
        },

        async getAllChats() {
            const chats = [];
            const keys = Object.keys(localStorage);
            
            for (const key of keys) {
                if (key.startsWith(this.storage.prefix + 'chat_')) {
                    const chatId = key.replace(this.storage.prefix, '');
                    const chat = await this.getChat(chatId);
                    if (chat) {
                        chats.push(chat);
                    }
                }
            }

            // Sort by last modified (newest first)
            return chats.sort((a, b) => (b.lastModified || b.createdAt) - (a.lastModified || a.createdAt));
        },

        async updateChat(chatId, updates) {
            let chat = await this.getChat(chatId);
            if (!chat) {
                console.warn(`[ChatRepository] Chat ${chatId} not found for update`);
                return null;
            }

            // Merge updates
            chat = {
                ...chat,
                ...updates,
                lastModified: Date.now()
            };

            // Update cache
            this.chatCache.set(chatId, chat);

            // Queue for batch save
            this.queueBatchOperation('save', chatId, chat);

            this.events.publish('chatUpdated', { chatId, chat, updates });
            return chat;
        },

        async deleteChat(chatId) {
            // Remove from cache
            this.chatCache.delete(chatId);

            // Queue for batch delete
            this.queueBatchOperation('delete', chatId);

            console.log(`[ChatRepository] Queued deletion for chat: ${chatId}`);
            this.events.publish('chatDeleted', { chatId });

            return true;
        },

        // === MESSAGE OPERATIONS ===

        async addMessage(chatId, message) {
            const chat = await this.getChat(chatId);
            if (!chat) {
                console.error(`[ChatRepository] Cannot add message to non-existent chat: ${chatId}`);
                return null;
            }

            const fullMessage = {
                id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                content: message.content,
                type: message.type || 'user',
                timestamp: message.timestamp || Date.now(),
                attachments: message.attachments || [],
                metadata: message.metadata || {}
            };

            chat.messages.push(fullMessage);
            chat.lastModified = Date.now();
            chat.metadata.messageCount = chat.messages.length;

            // Update title if first user message
            if (chat.messages.filter(m => m.type === 'user').length === 1 && message.type === 'user') {
                chat.title = this.generateChatTitle(message.content);
            }

            // Update cache
            this.chatCache.set(chatId, chat);

            // Queue for batch save
            this.queueBatchOperation('save', chatId, chat);

            this.events.publish('messageAdded', { chatId, message: fullMessage, chat });
            return fullMessage;
        },

        async getMessages(chatId, options = {}) {
            const chat = await this.getChat(chatId);
            if (!chat) return [];

            let messages = chat.messages || [];

            // Apply filters
            if (options.type) {
                messages = messages.filter(m => m.type === options.type);
            }

            if (options.since) {
                messages = messages.filter(m => m.timestamp > options.since);
            }

            // Apply pagination
            if (options.limit || options.offset) {
                const offset = options.offset || 0;
                const limit = options.limit || messages.length;
                messages = messages.slice(offset, offset + limit);
            }

            return messages;
        },

        async updateMessage(chatId, messageId, updates) {
            const chat = await this.getChat(chatId);
            if (!chat) return null;

            const messageIndex = chat.messages.findIndex(m => m.id === messageId);
            if (messageIndex === -1) return null;

            chat.messages[messageIndex] = {
                ...chat.messages[messageIndex],
                ...updates,
                lastModified: Date.now()
            };

            chat.lastModified = Date.now();

            // Update cache
            this.chatCache.set(chatId, chat);

            // Queue for batch save
            this.queueBatchOperation('save', chatId, chat);

            this.events.publish('messageUpdated', { chatId, messageId, updates, chat });
            return chat.messages[messageIndex];
        },

        async deleteMessage(chatId, messageId) {
            const chat = await this.getChat(chatId);
            if (!chat) return false;

            const initialLength = chat.messages.length;
            chat.messages = chat.messages.filter(m => m.id !== messageId);

            if (chat.messages.length < initialLength) {
                chat.lastModified = Date.now();
                chat.metadata.messageCount = chat.messages.length;

                // Update cache
                this.chatCache.set(chatId, chat);

                // Queue for batch save
                this.queueBatchOperation('save', chatId, chat);

                this.events.publish('messageDeleted', { chatId, messageId, chat });
                return true;
            }

            return false;
        },

        // === BATCH OPERATIONS ===

        queueBatchOperation(operation, chatId, data = null) {
            this.batchOperations.push({
                operation,
                chatId,
                data,
                timestamp: Date.now()
            });

            // Process immediately if queue is getting large
            if (this.batchOperations.length >= 10) {
                this.processBatchOperations();
            }
        },

        async processBatchOperations() {
            if (this.batchOperations.length === 0) return;

            const operations = [...this.batchOperations];
            this.batchOperations = [];

            // Group operations by chatId to avoid conflicts
            const groupedOps = operations.reduce((groups, op) => {
                if (!groups[op.chatId]) groups[op.chatId] = [];
                groups[op.chatId].push(op);
                return groups;
            }, {});

            const promises = Object.entries(groupedOps).map(async ([chatId, ops]) => {
                // Use the latest operation for each chat
                const latestOp = ops[ops.length - 1];
                
                try {
                    if (latestOp.operation === 'save') {
                        await this.storage.set(chatId, latestOp.data);
                    } else if (latestOp.operation === 'delete') {
                        await this.storage.remove(chatId);
                    }
                } catch (error) {
                    console.error(`[ChatRepository] Batch operation failed for ${chatId}:`, error);
                    
                    // Re-queue failed operations
                    this.batchOperations.push(latestOp);
                }
            });

            await Promise.all(promises);
            
            if (operations.length > 0) {
                console.log(`[ChatRepository] Processed ${operations.length} batch operations`);
            }
        },

        // === SEARCH AND FILTERING ===

        async searchChats(query, options = {}) {
            const allChats = await this.getAllChats();
            
            if (!query) return allChats;

            const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 0);
            
            return allChats.filter(chat => {
                // Search in title
                const titleMatch = searchTerms.some(term => 
                    chat.title.toLowerCase().includes(term)
                );

                // Search in messages if enabled
                const messageMatch = options.searchMessages !== false && 
                    chat.messages.some(msg => 
                        searchTerms.some(term => 
                            msg.content.toLowerCase().includes(term)
                        )
                    );

                return titleMatch || messageMatch;
            }).slice(0, options.limit || 50); // Limit results for performance
        },

        async getRecentChats(limit = 10) {
            const allChats = await this.getAllChats();
            return allChats.slice(0, limit);
        },

        async getChatsByDateRange(startDate, endDate) {
            const allChats = await this.getAllChats();
            
            return allChats.filter(chat => {
                const chatDate = chat.lastModified || chat.createdAt;
                return chatDate >= startDate && chatDate <= endDate;
            });
        },

        // === UTILITY METHODS ===

        generateChatTitle(content) {
            if (!content) return 'New Chat';
            
            // Clean and truncate content
            const cleanContent = content
                .replace(/[^\w\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            
            const maxLength = 50;
            if (cleanContent.length <= maxLength) {
                return cleanContent;
            }
            
            return cleanContent.substring(0, maxLength).trim() + '...';
        },

        invalidateCache(chatId) {
            this.chatCache.delete(chatId);
        },

        clearCache() {
            this.chatCache.clear();
            console.log('[ChatRepository] Cache cleared');
        },

        // === STATISTICS ===

        async getStatistics() {
            const allChats = await this.getAllChats();
            
            const stats = {
                totalChats: allChats.length,
                totalMessages: 0,
                oldestChat: null,
                newestChat: null,
                averageMessagesPerChat: 0,
                cacheSize: this.chatCache.size,
                pendingOperations: this.batchOperations.length
            };

            if (allChats.length > 0) {
                stats.totalMessages = allChats.reduce((sum, chat) => sum + (chat.messages?.length || 0), 0);
                stats.averageMessagesPerChat = Math.round(stats.totalMessages / allChats.length);
                
                stats.oldestChat = allChats.reduce((oldest, chat) => 
                    !oldest || chat.createdAt < oldest.createdAt ? chat : oldest
                );
                
                stats.newestChat = allChats.reduce((newest, chat) => 
                    !newest || (chat.lastModified || chat.createdAt) > (newest.lastModified || newest.createdAt) ? chat : newest
                );
            }

            return stats;
        },

        // === EXPORT/IMPORT ===

        async exportChat(chatId) {
            const chat = await this.getChat(chatId);
            if (!chat) return null;

            return {
                id: chat.id,
                title: chat.title,
                createdAt: new Date(chat.createdAt).toISOString(),
                lastModified: new Date(chat.lastModified).toISOString(),
                messages: chat.messages.map(msg => ({
                    id: msg.id,
                    type: msg.type,
                    content: msg.content,
                    timestamp: new Date(msg.timestamp).toISOString(),
                    attachments: msg.attachments || []
                })),
                metadata: chat.metadata || {}
            };
        },

        async importChat(chatData) {
            const chat = {
                id: chatData.id || `chat_${Date.now()}`,
                title: chatData.title || 'Imported Chat',
                createdAt: new Date(chatData.createdAt).getTime() || Date.now(),
                lastModified: Date.now(),
                messages: (chatData.messages || []).map(msg => ({
                    id: msg.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    type: msg.type || 'user',
                    content: msg.content,
                    timestamp: new Date(msg.timestamp).getTime() || Date.now(),
                    attachments: msg.attachments || []
                })),
                metadata: {
                    messageCount: chatData.messages?.length || 0,
                    imported: true,
                    importedAt: Date.now(),
                    ...chatData.metadata
                }
            };

            // Add to cache
            this.chatCache.set(chat.id, chat);

            // Queue for batch save
            this.queueBatchOperation('save', chat.id, chat);

            this.events.publish('chatImported', { chat });
            return chat;
        },

        // === CLEANUP ===

        cleanup() {
            console.log('[ChatRepository] Cleaning up resources');
            
            // Process any pending batch operations
            this.processBatchOperations();
            
            // Clear interval
            if (this.batchInterval) {
                clearInterval(this.batchInterval);
                this.batchInterval = null;
            }
            
            // Clear cache of old items (keep recent ones)
            const now = Date.now();
            const maxAge = 10 * 60 * 1000; // 10 minutes
            
            for (const [chatId, chat] of this.chatCache) {
                if (now - (chat.lastAccessed || 0) > maxAge) {
                    this.chatCache.delete(chatId);
                }
            }
            
            console.log(`[ChatRepository] Cleanup completed. Cache size: ${this.chatCache.size}`);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('core/chat-repository', chatRepository);
    }
})();