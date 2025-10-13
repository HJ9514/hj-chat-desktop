// Auto-Save and Recovery Module
// Handles automatic saving, session recovery, and draft management

(function() {
    const autosave = {
        name: 'enhancements/autosave',

        init(app) {
            console.log('[AutoSave] Initializing auto-save and recovery');
            this.app = app;
            this.setupAutoSave();
            this.checkForRecovery();
            this.setupBeforeUnload();
            return this;
        },

        config: {
            saveInterval: 30000, // 30 seconds
            draftInterval: 5000, // 5 seconds
            maxRecoveryAge: 24 * 60 * 60 * 1000 // 24 hours
        },

        setupAutoSave() {
            // Auto-save current chat
            setInterval(() => {
                this.saveCurrentChat();
            }, this.config.saveInterval);

            // Auto-save draft message
            const messageInput = document.getElementById('messageInput');
            if (messageInput) {
                let draftTimer;

                messageInput.addEventListener('input', () => {
                    clearTimeout(draftTimer);
                    draftTimer = setTimeout(() => {
                        this.saveDraft(messageInput.value);
                    }, this.config.draftInterval);
                });

                // Restore draft on load
                this.restoreDraft();
            }

            // Save on important events
            this.app.events.subscribe('messageSent', () => {
                this.saveCurrentChat();
                this.clearDraft();
            });

            this.app.events.subscribe('messageReceived', () => {
                this.saveCurrentChat();
            });

            this.app.events.subscribe('chatDeleted', () => {
                this.clearRecoveryData();
            });
        },

        saveCurrentChat() {
            const currentChatId = this.app.state.currentChatId;
            if (!currentChatId) return;

            const messages = this.app.getModule('ui/messages');
            const storage = this.app.getModule('storage');

            if (messages && storage) {
                const chat = storage.get(currentChatId);
                if (chat) {
                    // Get current messages
                    const messageElements = document.querySelectorAll('.message');
                    const currentMessages = Array.from(messageElements).map(el => {
                        const isUser = el.classList.contains('message-user');
                        const content = el.querySelector('.message-content')?.textContent || '';
                        return {
                            type: isUser ? 'user' : 'assistant',
                            content: content,
                            timestamp: Date.now()
                        };
                    });

                    // Update chat
                    chat.messages = currentMessages;
                    chat.lastSaved = Date.now();
                    storage.set(currentChatId, chat);

                    // Save recovery data
                    this.saveRecoveryData(currentChatId, chat);

                    console.log('[AutoSave] Chat saved automatically');
                }
            }
        },

        saveDraft(content) {
            if (!content) return;

            const draft = {
                content: content,
                chatId: this.app.state.currentChatId,
                timestamp: Date.now()
            };

            sessionStorage.setItem('hj_chat_draft', JSON.stringify(draft));
            console.log('[AutoSave] Draft saved');
        },

        restoreDraft() {
            const draftData = sessionStorage.getItem('hj_chat_draft');
            if (!draftData) return;

            try {
                const draft = JSON.parse(draftData);
                const age = Date.now() - draft.timestamp;

                // Only restore if draft is less than 1 hour old
                if (age < 60 * 60 * 1000) {
                    const messageInput = document.getElementById('messageInput');
                    if (messageInput && !messageInput.value) {
                        messageInput.value = draft.content;

                        // Show notification
                        const notifications = this.app.getModule('ui/notifications');
                        if (notifications) {
                            notifications.showInfo('Draft message restored');
                        }
                    }
                }
            } catch (e) {
                console.error('[AutoSave] Error restoring draft:', e);
            }
        },

        clearDraft() {
            sessionStorage.removeItem('hj_chat_draft');
        },

        saveRecoveryData(chatId, chat) {
            const recovery = {
                chatId: chatId,
                chat: chat,
                timestamp: Date.now(),
                url: window.location.href,
                userAgent: navigator.userAgent
            };

            // Save to localStorage with expiry
            const recoveryKey = `hj_chat_recovery_${chatId}`;
            localStorage.setItem(recoveryKey, JSON.stringify(recovery));

            // Also save list of recovery keys
            let recoveryList = JSON.parse(localStorage.getItem('hj_chat_recovery_list') || '[]');
            if (!recoveryList.includes(recoveryKey)) {
                recoveryList.push(recoveryKey);
                localStorage.setItem('hj_chat_recovery_list', JSON.stringify(recoveryList));
            }

            // Clean old recovery data
            this.cleanOldRecoveryData();
        },

        checkForRecovery() {
            const recoveryList = JSON.parse(localStorage.getItem('hj_chat_recovery_list') || '[]');

            const validRecoveries = [];
            const now = Date.now();

            recoveryList.forEach(key => {
                const data = localStorage.getItem(key);
                if (data) {
                    try {
                        const recovery = JSON.parse(data);
                        const age = now - recovery.timestamp;

                        if (age < this.config.maxRecoveryAge) {
                            validRecoveries.push(recovery);
                        } else {
                            // Remove old recovery data
                            localStorage.removeItem(key);
                        }
                    } catch (e) {
                        console.error('[AutoSave] Invalid recovery data:', e);
                        localStorage.removeItem(key);
                    }
                }
            });

            if (validRecoveries.length > 0) {
                this.showRecoveryPrompt(validRecoveries);
            }
        },

        showRecoveryPrompt(recoveries) {
            // Sort by timestamp, newest first
            recoveries.sort((a, b) => b.timestamp - a.timestamp);

            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal-content" style="max-width: 500px;">
                    <div class="modal-header">
                        <h2>Recover Unsaved Chats</h2>
                    </div>
                    <div class="modal-body">
                        <p>Found ${recoveries.length} chat session(s) that can be recovered:</p>
                        <div style="margin-top: 15px;">
                            ${recoveries.map((r, i) => `
                                <div style="padding: 10px; margin: 5px 0; background: var(--bg-tertiary); border-radius: 8px;">
                                    <div><strong>${r.chat.title || 'Untitled Chat'}</strong></div>
                                    <div style="font-size: 12px; color: var(--text-secondary);">
                                        ${new Date(r.timestamp).toLocaleString()}
                                        • ${r.chat.messages?.length || 0} messages
                                    </div>
                                    <button
                                        class="btn-primary"
                                        style="margin-top: 8px; padding: 5px 10px; font-size: 12px;"
                                        onclick="window.OllamaApp.getModule('enhancements/autosave').recoverChat(${i})"
                                    >
                                        Recover
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button onclick="this.closest('.modal-overlay').remove()">Dismiss</button>
                        <button
                            class="btn-primary"
                            onclick="window.OllamaApp.getModule('enhancements/autosave').clearAllRecoveryData(); this.closest('.modal-overlay').remove();"
                        >
                            Clear All
                        </button>
                    </div>
                </div>
            `;

            // Store recoveries for recovery function
            this.pendingRecoveries = recoveries;

            document.body.appendChild(modal);
        },

        recoverChat(index) {
            const recovery = this.pendingRecoveries[index];
            if (!recovery) return;

            const storage = this.app.getModule('storage');
            const sidebar = this.app.getModule('ui/sidebar');
            const messages = this.app.getModule('ui/messages');

            if (storage && sidebar && messages) {
                // Save recovered chat
                storage.set(recovery.chatId, recovery.chat);

                // Load the chat
                sidebar.loadChat(recovery.chatId);

                // Show notification
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess('Chat recovered successfully');
                }

                // Remove recovery data
                localStorage.removeItem(`hj_chat_recovery_${recovery.chatId}`);

                // Close modal
                document.querySelector('.modal-overlay')?.remove();
            }
        },

        cleanOldRecoveryData() {
            const recoveryList = JSON.parse(localStorage.getItem('hj_chat_recovery_list') || '[]');
            const now = Date.now();
            const validKeys = [];

            recoveryList.forEach(key => {
                const data = localStorage.getItem(key);
                if (data) {
                    try {
                        const recovery = JSON.parse(data);
                        const age = now - recovery.timestamp;

                        if (age < this.config.maxRecoveryAge) {
                            validKeys.push(key);
                        } else {
                            localStorage.removeItem(key);
                        }
                    } catch (e) {
                        localStorage.removeItem(key);
                    }
                }
            });

            localStorage.setItem('hj_chat_recovery_list', JSON.stringify(validKeys));
        },

        clearRecoveryData() {
            const currentChatId = this.app.state.currentChatId;
            if (currentChatId) {
                localStorage.removeItem(`hj_chat_recovery_${currentChatId}`);
            }
        },

        clearAllRecoveryData() {
            const recoveryList = JSON.parse(localStorage.getItem('hj_chat_recovery_list') || '[]');
            recoveryList.forEach(key => {
                localStorage.removeItem(key);
            });
            localStorage.removeItem('hj_chat_recovery_list');

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('All recovery data cleared');
            }
        },

        setupBeforeUnload() {
            // Save before page unload
            window.addEventListener('beforeunload', (e) => {
                this.saveCurrentChat();

                // Check for unsaved draft
                const messageInput = document.getElementById('messageInput');
                if (messageInput && messageInput.value.trim()) {
                    this.saveDraft(messageInput.value);
                    e.preventDefault();
                    e.returnValue = 'You have an unsaved message. Are you sure you want to leave?';
                }
            });

            // Save on visibility change (tab switch, minimize)
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    this.saveCurrentChat();
                }
            });

            // Save on window blur (losing focus)
            window.addEventListener('blur', () => {
                this.saveCurrentChat();
            });
        },

        // Export state for debugging
        exportState() {
            const state = {
                currentChat: this.app.state.currentChatId,
                draft: sessionStorage.getItem('hj_chat_draft'),
                recoveryList: localStorage.getItem('hj_chat_recovery_list'),
                timestamp: Date.now()
            };

            const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `hj_chat_state_${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/autosave', autosave);
    }
})();