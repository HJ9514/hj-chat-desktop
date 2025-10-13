/**
 * Chat Search & Filter Module
 * Provides search within current chat with highlighting and filtering capabilities.
 * @module features/chat-search
 */

(function() {
    const chatSearch = {
        name: 'features/chat-search',
        isOpen: false,
        currentQuery: '',
        currentMatches: [],
        currentIndex: -1,

        /**
         * Initializes the chat search module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Chat Search] Initializing chat search module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Chat Search] Required modules not available');
                return this;
            }

            this.createSearchUI();
            this.setupEventHandlers();

            return this;
        },

        createSearchUI() {
            // Search bar container (initially hidden)
            const searchBar = this.dom.create('div', 'chat-search-bar');
            searchBar.id = 'chatSearchBar';
            searchBar.style.display = 'none';
            searchBar.setAttribute('role', 'search');

            // Search input container
            const inputContainer = this.dom.create('div', 'search-input-container');

            // Search icon
            const searchIcon = this.dom.create('span', 'search-icon');
            searchIcon.textContent = '🔍';

            // Search input
            const searchInput = this.dom.create('input', 'search-input');
            searchInput.type = 'text';
            searchInput.placeholder = 'Search in conversation...';
            searchInput.id = 'chatSearchInput';
            searchInput.setAttribute('aria-label', 'Search in conversation');

            inputContainer.appendChild(searchIcon);
            inputContainer.appendChild(searchInput);

            // Navigation controls
            const navControls = this.dom.create('div', 'search-nav-controls');

            const matchCounter = this.dom.create('span', 'match-counter');
            matchCounter.id = 'matchCounter';
            matchCounter.textContent = '0/0';

            const prevBtn = this.dom.create('button', 'search-nav-btn');
            prevBtn.id = 'searchPrevBtn';
            prevBtn.textContent = '▲';
            prevBtn.title = 'Previous match';
            prevBtn.type = 'button';
            prevBtn.setAttribute('aria-label', 'Previous match');

            const nextBtn = this.dom.create('button', 'search-nav-btn');
            nextBtn.id = 'searchNextBtn';
            nextBtn.textContent = '▼';
            nextBtn.title = 'Next match';
            nextBtn.type = 'button';
            nextBtn.setAttribute('aria-label', 'Next match');

            navControls.appendChild(matchCounter);
            navControls.appendChild(prevBtn);
            navControls.appendChild(nextBtn);

            // Filter button
            const filterBtn = this.dom.create('button', 'search-filter-btn');
            filterBtn.id = 'searchFilterBtn';
            filterBtn.textContent = '⚙️';
            filterBtn.title = 'Filters';
            filterBtn.type = 'button';
            filterBtn.setAttribute('aria-label', 'Open search filters');

            // Close button
            const closeBtn = this.dom.create('button', 'search-close-btn');
            closeBtn.id = 'searchCloseBtn';
            closeBtn.textContent = '✕';
            closeBtn.title = 'Close search';
            closeBtn.type = 'button';
            closeBtn.setAttribute('aria-label', 'Close search');

            searchBar.appendChild(inputContainer);
            searchBar.appendChild(navControls);
            searchBar.appendChild(filterBtn);
            searchBar.appendChild(closeBtn);

            // Insert search bar before chat area
            const chatArea = this.dom.get('chatArea');
            if (chatArea && chatArea.parentNode) {
                chatArea.parentNode.insertBefore(searchBar, chatArea);
            }
        },

        setupEventHandlers() {
            // Search input
            const searchInput = this.dom.get('chatSearchInput');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    this.performSearch(e.target.value);
                });

                searchInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (e.shiftKey) {
                            this.previousMatch();
                        } else {
                            this.nextMatch();
                        }
                    } else if (e.key === 'Escape') {
                        this.closeSearch();
                    }
                });
            }

            // Navigation buttons
            const prevBtn = this.dom.get('searchPrevBtn');
            if (prevBtn) {
                prevBtn.onclick = () => this.previousMatch();
            }

            const nextBtn = this.dom.get('searchNextBtn');
            if (nextBtn) {
                nextBtn.onclick = () => this.nextMatch();
            }

            // Filter button
            const filterBtn = this.dom.get('searchFilterBtn');
            if (filterBtn) {
                filterBtn.onclick = () => this.toggleFilters();
            }

            // Close button
            const closeBtn = this.dom.get('searchCloseBtn');
            if (closeBtn) {
                closeBtn.onclick = () => this.closeSearch();
            }

            // Listen for Ctrl+F to open search
            document.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'f') {
                    e.preventDefault();
                    this.openSearch();
                }
            });
        },

        /**
         * Opens the search bar
         */
        openSearch() {
            const searchBar = this.dom.get('chatSearchBar');
            const searchInput = this.dom.get('chatSearchInput');

            if (searchBar) {
                searchBar.style.display = 'flex';
                this.isOpen = true;

                if (searchInput) {
                    searchInput.focus();
                    searchInput.select();
                }
            }
        },

        /**
         * Closes the search bar and clears highlights
         */
        closeSearch() {
            const searchBar = this.dom.get('chatSearchBar');
            const searchInput = this.dom.get('chatSearchInput');

            if (searchBar) {
                searchBar.style.display = 'none';
                this.isOpen = false;
            }

            if (searchInput) {
                searchInput.value = '';
            }

            this.clearHighlights();
            this.currentQuery = '';
            this.currentMatches = [];
            this.currentIndex = -1;
            this.updateMatchCounter();
        },

        /**
         * Performs search in the current chat
         * @param {string} query - The search query
         */
        performSearch(query) {
            this.currentQuery = query.trim();

            // Clear previous highlights
            this.clearHighlights();

            if (this.currentQuery.length === 0) {
                this.currentMatches = [];
                this.currentIndex = -1;
                this.updateMatchCounter();
                return;
            }

            // Find all messages
            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            const messages = chatArea.querySelectorAll('.message:not(#typing-indicator)');
            this.currentMatches = [];

            messages.forEach((message) => {
                const contentDiv = message.querySelector('.message-content');
                if (!contentDiv) return;

                const text = contentDiv.textContent;
                const lowerText = text.toLowerCase();
                const lowerQuery = this.currentQuery.toLowerCase();

                if (lowerText.includes(lowerQuery)) {
                    // Highlight matches
                    this.highlightText(contentDiv, this.currentQuery);
                    this.currentMatches.push(message);
                }
            });

            // Jump to first match
            if (this.currentMatches.length > 0) {
                this.currentIndex = 0;
                this.jumpToMatch(0);
            }

            this.updateMatchCounter();
        },

        /**
         * Highlights text within an element
         * @param {HTMLElement} element - The element to highlight within
         * @param {string} query - The text to highlight
         */
        highlightText(element, query) {
            const text = element.textContent;
            const lowerText = text.toLowerCase();
            const lowerQuery = query.toLowerCase();

            let startIndex = 0;
            const fragments = [];

            while (true) {
                const index = lowerText.indexOf(lowerQuery, startIndex);
                if (index === -1) break;

                // Add text before match
                if (index > startIndex) {
                    fragments.push(document.createTextNode(text.substring(startIndex, index)));
                }

                // Add highlighted match
                const mark = this.dom.create('mark', 'search-highlight');
                mark.textContent = text.substring(index, index + query.length);
                fragments.push(mark);

                startIndex = index + query.length;
            }

            // Add remaining text
            if (startIndex < text.length) {
                fragments.push(document.createTextNode(text.substring(startIndex)));
            }

            // Replace content
            element.textContent = '';
            fragments.forEach(fragment => element.appendChild(fragment));
        },

        /**
         * Clears all search highlights
         */
        clearHighlights() {
            const chatArea = this.dom.get('chatArea');
            if (!chatArea) return;

            const highlights = chatArea.querySelectorAll('.search-highlight');
            highlights.forEach(mark => {
                const parent = mark.parentNode;
                parent.replaceChild(document.createTextNode(mark.textContent), mark);
                parent.normalize();
            });

            const activeHighlights = chatArea.querySelectorAll('.search-highlight-active');
            activeHighlights.forEach(mark => {
                mark.classList.remove('search-highlight-active');
            });
        },

        /**
         * Jumps to a specific match
         * @param {number} index - The match index to jump to
         */
        jumpToMatch(index) {
            if (index < 0 || index >= this.currentMatches.length) return;

            const message = this.currentMatches[index];
            if (!message) return;

            // Remove active class from all highlights
            const chatArea = this.dom.get('chatArea');
            if (chatArea) {
                const activeHighlights = chatArea.querySelectorAll('.search-highlight-active');
                activeHighlights.forEach(mark => {
                    mark.classList.remove('search-highlight-active');
                });
            }

            // Add active class to current match
            const highlights = message.querySelectorAll('.search-highlight');
            if (highlights.length > 0) {
                highlights[0].classList.add('search-highlight-active');
            }

            // Scroll to message
            message.scrollIntoView({ behavior: 'smooth', block: 'center' });
        },

        /**
         * Navigates to the next match
         */
        nextMatch() {
            if (this.currentMatches.length === 0) return;

            this.currentIndex = (this.currentIndex + 1) % this.currentMatches.length;
            this.jumpToMatch(this.currentIndex);
            this.updateMatchCounter();
        },

        /**
         * Navigates to the previous match
         */
        previousMatch() {
            if (this.currentMatches.length === 0) return;

            this.currentIndex = this.currentIndex - 1;
            if (this.currentIndex < 0) {
                this.currentIndex = this.currentMatches.length - 1;
            }
            this.jumpToMatch(this.currentIndex);
            this.updateMatchCounter();
        },

        /**
         * Updates the match counter display
         */
        updateMatchCounter() {
            const counter = this.dom.get('matchCounter');
            if (counter) {
                if (this.currentMatches.length === 0) {
                    counter.textContent = '0/0';
                } else {
                    counter.textContent = `${this.currentIndex + 1}/${this.currentMatches.length}`;
                }
            }
        },

        /**
         * Toggles the filter options (placeholder for future implementation)
         */
        toggleFilters() {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('Filter options coming soon!');
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/chat-search', chatSearch);
    }
})();
