/**
 * Empty State Feature Module
 * Displays a helpful empty state UI when no messages exist in the chat.
 * @module features/empty-state
 */

(function() {
    const emptyState = {
        name: 'features/empty-state',
        emptyStateElement: null,
        isVisible: false,

        /**
         * Initializes the empty state module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Empty State] Initializing empty state module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Empty State] Required modules not available');
                return this;
            }

            this.setupEventHandlers();
            this.checkAndShowEmptyState();

            return this;
        },

        /**
         * Sets up event handlers for empty state visibility
         */
        setupEventHandlers() {
            // Listen for message events to hide empty state
            this.events.subscribe('messageAdded', () => {
                this.hideEmptyState();
            });

            // Listen for clear chat to show empty state
            this.events.subscribe('chatCleared', () => {
                this.showEmptyState();
            });

            // Listen for new chat to show empty state
            this.events.subscribe('newChat', () => {
                this.showEmptyState();
            });
        },

        /**
         * Checks if chat area is empty and shows empty state if needed
         */
        checkAndShowEmptyState() {
            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            // Check if there are any messages
            const messages = chatArea.querySelectorAll('.message:not(#typing-indicator)');
            if (messages.length === 0) {
                this.showEmptyState();
            }
        },

        /**
         * Displays the empty state UI
         */
        showEmptyState() {
            const chatArea = this.dom.get('chatArea');
            if (!chatArea || this.isVisible) return;

            console.log('[Empty State] Showing empty state');

            // Create empty state element
            this.emptyStateElement = this.createEmptyStateElement();
            chatArea.appendChild(this.emptyStateElement);
            this.isVisible = true;
        },

        /**
         * Hides the empty state UI
         */
        hideEmptyState() {
            if (!this.isVisible || !this.emptyStateElement) return;

            console.log('[Empty State] Hiding empty state');

            if (this.emptyStateElement && this.emptyStateElement.parentNode) {
                this.emptyStateElement.remove();
            }
            this.emptyStateElement = null;
            this.isVisible = false;
        },

        /**
         * Creates the empty state DOM element
         * @returns {HTMLElement} The empty state container element
         */
        createEmptyStateElement() {
            const container = this.dom.create('div', 'chat-empty-state');
            container.id = 'emptyState';

            const content = this.dom.create('div', 'empty-state-content');

            // Logo/Icon
            const icon = this.dom.create('div', 'empty-logo');
            icon.textContent = '💬';
            content.appendChild(icon);

            // Welcome heading
            const heading = this.dom.create('h2');
            heading.textContent = 'Ready to assist! 👋';
            content.appendChild(heading);

            // Quick actions section
            const quickActions = this.createQuickActionsSection();
            content.appendChild(quickActions);

            // Tips section
            const tips = this.createTipsSection();
            content.appendChild(tips);

            container.appendChild(content);
            return container;
        },

        createQuickActionsSection() {
            const section = this.dom.create('div', 'quick-actions');

            const title = this.dom.create('h3');
            title.textContent = 'Try asking:';
            section.appendChild(title);

            const suggestionsContainer = this.dom.create('div', 'suggestion-cards');

            const suggestions = [
                { icon: '🔬', text: 'Explain quantum computing in simple terms' },
                { icon: '✍️', text: 'Write a creative story about...' },
                { icon: '🐛', text: 'Help me debug this code' },
                { icon: '📄', text: 'Summarize this document' }
            ];

            suggestions.forEach(suggestion => {
                const card = this.createSuggestionCard(suggestion.icon, suggestion.text);
                suggestionsContainer.appendChild(card);
            });

            section.appendChild(suggestionsContainer);
            return section;
        },

        createSuggestionCard(icon, text) {
            const card = this.dom.create('button', 'suggestion-card');
            card.setAttribute('type', 'button');

            const iconSpan = this.dom.create('span', 'suggestion-icon');
            iconSpan.textContent = icon;
            card.appendChild(iconSpan);

            const textSpan = this.dom.create('span', 'suggestion-text');
            textSpan.textContent = text;
            card.appendChild(textSpan);

            // Add click handler to fill the prompt
            card.onclick = () => {
                this.fillPrompt(text);
            };

            return card;
        },

        createTipsSection() {
            const section = this.dom.create('div', 'tips');

            const title = this.dom.create('h3');
            title.textContent = '💡 Pro Tips';
            section.appendChild(title);

            const tipsList = this.dom.create('ul');

            const tips = [
                '📎 Attach files for analysis',
                '🎤 Use voice input for hands-free interaction',
                '🔌 Connect MCP servers for file access',
                '⚙️ Switch AI models for different tasks'
            ];

            tips.forEach(tipText => {
                const listItem = this.dom.create('li');
                listItem.textContent = tipText;
                tipsList.appendChild(listItem);
            });

            section.appendChild(tipsList);
            return section;
        },

        /**
         * Fills the user input with suggested text
         * @param {string} text - The text to fill in the input field
         */
        fillPrompt(text) {
            console.log('[Empty State] Filling prompt:', text);

            const userInput = this.dom.get('userInput');
            if (userInput) {
                userInput.value = text;
                userInput.focus();

                // Trigger input event to update any listeners
                const event = new Event('input', { bubbles: true });
                userInput.dispatchEvent(event);
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/empty-state', emptyState);
    }
})();
