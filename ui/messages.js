// Messages UI Module
// Handles message display and management

(function() {
    const messages = {
        name: 'ui/messages',
        messageList: [],
        typingIndicator: null,

        init(app) {
            console.log('[Messages] Initializing messages UI');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.setupEventHandlers();
            return this;
        },

        setupEventHandlers() {
            // Listen for send message event
            this.events.subscribe('sendMessage', () => {
                this.handleSendMessage();
            });
        },

        handleSendMessage() {
            const input = this.dom.get('userInput');
            const sendBtn = this.dom.get('sendBtn');

            if (!input) return;

            const message = input.value.trim();
            if (!message && (!this.app.state.attachedFiles || this.app.state.attachedFiles.length === 0)) {
                return;
            }

            // Disable send button to prevent multiple clicks
            if (sendBtn) {
                sendBtn.disabled = true;
                sendBtn.style.opacity = '0.5';
                sendBtn.style.cursor = 'not-allowed';
            }

            // Add user message
            this.addMessage(message || '📎 Files attached', 'user', this.app.state.attachedFiles);

            // Save to chat history
            const chat = this.app.getModule('features/chat');
            if (chat) {
                chat.addMessageToHistory(message, 'user', this.app.state.attachedFiles);
            }

            // Clear input
            input.value = '';

            // Clear attached files
            this.app.state.attachedFiles = [];
            this.dom.clear('attachedFiles');

            // Show typing
            this.showTyping();

            // Get response
            this.getDemoResponse(message);
        },

        addMessage(content, type = 'assistant', attachments = []) {
            console.log(`[Messages] Adding ${type} message`);

            const chatArea = this.dom.get('chatArea');
            if (!chatArea) {
                console.error('[Messages] Chat area not found');
                return;
            }

            // Create message element
            const messageDiv = this.createMessageElement(content, type, attachments);
            chatArea.appendChild(messageDiv);

            // Add to list
            this.messageList.push({
                content,
                type,
                attachments,
                timestamp: new Date()
            });

            // Emit event for empty state to hide
            this.events.publish('messageAdded', { content, type, attachments });

            // Limit messages in DOM
            this.limitMessages();

            // Scroll to bottom
            this.scrollToBottom();

            return messageDiv;
        },

        createMessageElement(content, type, attachments) {
            const messageDiv = this.dom.create('div', `message message-${type}`);
            messageDiv.dataset.timestamp = new Date().toISOString();

            // Message bubble container
            const bubbleDiv = this.dom.create('div', 'message-bubble');

            // Avatar
            const avatarDiv = this.dom.create('div', 'message-avatar');
            avatarDiv.textContent = type === 'user' ? '👤' : '🤖';
            avatarDiv.setAttribute('aria-label', type === 'user' ? 'User' : 'AI Assistant');
            messageDiv.appendChild(avatarDiv);

            // Message content container
            const contentContainer = this.dom.create('div', 'message-content-container');

            // Content - Use textContent to prevent XSS
            const contentDiv = this.dom.create('div', 'message-content');
            contentDiv.textContent = content; // Safe from XSS
            contentContainer.appendChild(contentDiv);

            // Attachments
            if (attachments && attachments.length > 0) {
                const attachDiv = this.dom.create('div', 'message-attachments');
                attachments.forEach(file => {
                    const fileDiv = this.dom.create('div', 'attachment');
                    fileDiv.textContent = `📄 ${file.name || file}`; // Safe from XSS
                    attachDiv.appendChild(fileDiv);
                });
                contentContainer.appendChild(attachDiv);
            }

            // Footer with timestamp and actions
            const footerDiv = this.dom.create('div', 'message-footer');

            // Timestamp with tooltip
            const now = new Date();
            const timestamp = this.dom.create('span', 'message-timestamp');
            timestamp.textContent = now.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
            timestamp.title = now.toLocaleString(); // Full date/time on hover
            timestamp.setAttribute('aria-label', `Sent at ${now.toLocaleString()}`);
            footerDiv.appendChild(timestamp);

            // Actions
            const actions = this.createMessageActions(type, content);
            footerDiv.appendChild(actions);

            contentContainer.appendChild(footerDiv);
            bubbleDiv.appendChild(contentContainer);
            messageDiv.appendChild(bubbleDiv);

            return messageDiv;
        },

        createMessageActions(type, content) {
            const actionsDiv = this.dom.create('span', 'message-actions');
            actionsDiv.setAttribute('role', 'toolbar');
            actionsDiv.setAttribute('aria-label', 'Message actions');

            // Copy button
            const copyBtn = this.dom.create('button', 'action-btn');
            copyBtn.textContent = '📋';
            copyBtn.title = 'Copy message';
            copyBtn.setAttribute('aria-label', 'Copy message to clipboard');
            copyBtn.type = 'button';
            copyBtn.onclick = () => {
                navigator.clipboard.writeText(content);
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess('Copied to clipboard');
                }
                copyBtn.textContent = '✓';
                setTimeout(() => copyBtn.textContent = '📋', 1500);
            };
            actionsDiv.appendChild(copyBtn);

            // Edit button for user messages
            if (type === 'user') {
                const editBtn = this.dom.create('button', 'action-btn');
                editBtn.textContent = '✏️';
                editBtn.title = 'Edit message';
                editBtn.setAttribute('aria-label', 'Edit message');
                editBtn.type = 'button';
                editBtn.onclick = (e) => this.editMessage(e.target.closest('.message'));
                actionsDiv.appendChild(editBtn);
            }

            // Regenerate button for assistant messages
            if (type === 'assistant') {
                const regenBtn = this.dom.create('button', 'action-btn');
                regenBtn.textContent = '🔄';
                regenBtn.title = 'Regenerate response';
                regenBtn.setAttribute('aria-label', 'Regenerate AI response');
                regenBtn.type = 'button';
                regenBtn.onclick = (e) => {
                    const messageElement = e.target.closest('.message');
                    this.regenerateResponse(messageElement);
                };
                actionsDiv.appendChild(regenBtn);
            }

            // Delete button
            const deleteBtn = this.dom.create('button', 'action-btn delete-btn');
            deleteBtn.textContent = '🗑️';
            deleteBtn.title = 'Delete message';
            deleteBtn.setAttribute('aria-label', 'Delete message');
            deleteBtn.type = 'button';
            deleteBtn.onclick = (e) => {
                const messageElement = e.target.closest('.message');
                if (confirm('Delete this message?')) {
                    messageElement.classList.add('message-deleting');
                    setTimeout(() => messageElement.remove(), 300);
                }
            };
            actionsDiv.appendChild(deleteBtn);

            return actionsDiv;
        },

        showTyping() {
            console.log('[Messages] Showing typing indicator');

            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            // Remove existing typing indicator
            this.hideTyping();

            // Create typing indicator
            this.typingIndicator = this.dom.create('div', 'message message-assistant typing');
            this.typingIndicator.id = 'typing-indicator';
            this.typingIndicator.setAttribute('aria-label', 'AI is typing');
            this.typingIndicator.setAttribute('role', 'status');

            // Avatar
            const avatarDiv = this.dom.create('div', 'message-avatar');
            avatarDiv.textContent = '🤖';
            this.typingIndicator.appendChild(avatarDiv);

            // Typing dots container
            const bubbleDiv = this.dom.create('div', 'message-bubble typing-bubble');
            const dots = this.dom.create('div', 'typing-dots');

            // Create animated dots
            for (let i = 0; i < 3; i++) {
                const dot = this.dom.create('span', 'typing-dot');
                dot.style.animationDelay = `${i * 0.15}s`;
                dots.appendChild(dot);
            }

            bubbleDiv.appendChild(dots);
            this.typingIndicator.appendChild(bubbleDiv);
            chatArea.appendChild(this.typingIndicator);

            this.scrollToBottom();
        },

        hideTyping() {
            console.log('[Messages] Hiding typing indicator');

            if (this.typingIndicator) {
                this.typingIndicator.remove();
                this.typingIndicator = null;
            }

            const existing = document.getElementById('typing-indicator');
            if (existing) existing.remove();
        },

        async getDemoResponse(message) {
            // Try to use real API first
            const api = this.app.getModule('services/api');
            const unifiedModelSelect = this.dom.get('unifiedModelSelect');
            const model = unifiedModelSelect ? unifiedModelSelect.value : 'ollama:tinyllama:latest';

            if (api && model !== 'demo') {
                try {
                    // Get active gem system prompt
                    const gems = this.app.getModule('features/gems');
                    let finalMessage = message;
                    if (gems) {
                        const systemPrompt = gems.getSystemPrompt();
                        if (systemPrompt) {
                            // Prepend system prompt in a more natural way
                            finalMessage = `${systemPrompt}\n\n${message}`;
                        }
                    }

                    const result = await api.sendMessage(finalMessage, model);
                    if (result && result.response) {
                        this.hideTyping();
                        this.addMessage(result.response, 'assistant');

                        // Re-enable send button
                        const sendBtn = this.dom.get('sendBtn');
                        if (sendBtn) {
                            sendBtn.disabled = false;
                            sendBtn.style.opacity = '1';
                            sendBtn.style.cursor = 'pointer';
                        }

                        // Focus input
                        const input = this.dom.get('userInput');
                        if (input) input.focus();
                        return;
                    }
                } catch (error) {
                    console.error('[Messages] API error, falling back to demo:', error);
                }
            }

            // Fall back to demo response
            setTimeout(() => {
                this.hideTyping();

                const responses = [
                    'I understand your message. The modular system is working perfectly!',
                    'Thanks for testing! All modules are loaded and functioning.',
                    'Great! The chat interface is fully operational.',
                    'Message received! Connect to Ollama for real AI responses.'
                ];

                const response = responses[Math.floor(Math.random() * responses.length)];
                this.addMessage(response, 'assistant');

                // Re-enable send button
                const sendBtn = this.dom.get('sendBtn');
                if (sendBtn) {
                    sendBtn.disabled = false;
                    sendBtn.style.opacity = '1';
                    sendBtn.style.cursor = 'pointer';
                }

                // Focus input
                const input = this.dom.get('userInput');
                if (input) input.focus();
            }, 1000 + Math.random() * 500);
        },

        editMessage(messageElement) {
            const contentDiv = messageElement.querySelector('.message-content');
            const currentContent = contentDiv.textContent;

            const input = prompt('Edit message:', currentContent);
            if (input && input !== currentContent) {
                // Sanitize input to prevent XSS
                contentDiv.textContent = this.sanitizeInput(input);
                // Could trigger resend here
            }
        },

        regenerateResponse(messageElement = null) {
            console.log('[Messages] Regenerating response', messageElement);

            // Find the assistant message to regenerate
            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            let targetAssistantMessage;
            if (messageElement) {
                // The messageElement passed is already the message div
                targetAssistantMessage = messageElement;
                console.log('[Messages] Using provided message element:', targetAssistantMessage);
            } else {
                // Fallback to last assistant message
                const assistantMessages = chatArea.querySelectorAll('.message-assistant');
                if (assistantMessages.length === 0) {
                    console.log('[Messages] No assistant messages found');
                    return;
                }
                targetAssistantMessage = assistantMessages[assistantMessages.length - 1];
                console.log('[Messages] Using last assistant message');
            }

            // Find the user message that prompted this assistant response
            let userMessage = null;
            let previousSibling = targetAssistantMessage.previousElementSibling;

            while (previousSibling) {
                if (previousSibling.classList.contains('message-user')) {
                    userMessage = previousSibling;
                    break;
                }
                previousSibling = previousSibling.previousElementSibling;
            }

            if (!userMessage) {
                console.log('[Messages] No user message found to regenerate response for');
                return;
            }

            // Get the original user message content
            const userContent = userMessage.querySelector('.message-content');
            const originalMessage = userContent ? userContent.textContent : '';

            console.log('[Messages] Regenerating with message:', originalMessage);

            // Remove the target assistant message
            targetAssistantMessage.remove();

            // Also remove from messageList array
            this.messageList = this.messageList.filter((msg, index) => {
                if (index === this.messageList.length - 1 && msg.type === 'assistant') {
                    return false;
                }
                return true;
            });

            // Show typing and regenerate response with the same user message
            this.showTyping();
            this.getDemoResponse(originalMessage);
        },

        limitMessages() {
            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            const messages = chatArea.querySelectorAll('.message:not(#typing-indicator)');
            const maxMessages = this.app.config.ui.maxMessages;

            if (messages.length > maxMessages) {
                for (let i = 0; i < messages.length - maxMessages; i++) {
                    messages[i].remove();
                }
            }
        },

        scrollToBottom(smooth = true) {
            const chatArea = this.dom.get('chatArea');
            if (chatArea) {
                if (smooth) {
                    chatArea.scrollTo({
                        top: chatArea.scrollHeight,
                        behavior: 'smooth'
                    });
                } else {
                    chatArea.scrollTop = chatArea.scrollHeight;
                }
            }
        },

        clearMessages() {
            console.log('[Messages] Clearing all messages');
            this.dom.clear('chatArea');
            this.messageList = [];

            // Emit event for empty state to show
            this.events.publish('chatCleared');
        },

        getMessages() {
            return this.messageList;
        },

        // Add sanitization helper
        sanitizeInput(input) {
            if (!input || typeof input !== 'string') return '';
            // Safely escape HTML by using textContent
            // This prevents XSS by converting special characters to HTML entities
            return input
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('ui/messages', messages);
    }
})();