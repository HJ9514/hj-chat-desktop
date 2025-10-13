/**
 * Mobile Navigation Module
 * Handles mobile navigation drawer, swipe gestures, and bottom sheet modals.
 * @module features/mobile-navigation
 */

(function() {
    const mobileNavigation = {
        name: 'features/mobile-navigation',
        isDrawerOpen: false,
        isBottomSheetOpen: false,
        touchStartX: 0,
        touchStartY: 0,
        touchEndX: 0,
        touchEndY: 0,
        minSwipeDistance: 50,
        currentBottomSheet: null,

        /**
         * Initializes the mobile navigation module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Mobile Navigation] Initializing mobile navigation');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Mobile Navigation] Required modules not available');
                return this;
            }

            // Only initialize on mobile devices
            if (this.isMobile()) {
                this.createMobileDrawer();
                this.setupSwipeGestures();
                this.setupEventHandlers();
            }

            return this;
        },

        /**
         * Checks if device is mobile
         * @returns {boolean} True if mobile device
         */
        isMobile() {
            return window.innerWidth <= 768 ||
                   /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        },

        /**
         * Creates the mobile navigation drawer
         */
        createMobileDrawer() {
            // Mobile drawer overlay
            const overlay = this.dom.create('div', 'mobile-drawer-overlay');
            overlay.id = 'mobileDrawerOverlay';
            overlay.onclick = () => this.closeDrawer();
            document.body.appendChild(overlay);

            // Mobile drawer
            const drawer = this.dom.create('div', 'mobile-drawer');
            drawer.id = 'mobileDrawer';
            drawer.setAttribute('role', 'navigation');
            drawer.setAttribute('aria-label', 'Mobile navigation drawer');

            // Drawer header
            const header = this.dom.create('div', 'drawer-header');

            const title = this.dom.create('h3', 'drawer-title');
            title.textContent = 'Navigation';
            header.appendChild(title);

            const closeBtn = this.dom.create('button', 'drawer-close-btn');
            closeBtn.textContent = '✕';
            closeBtn.title = 'Close drawer';
            closeBtn.type = 'button';
            closeBtn.setAttribute('aria-label', 'Close navigation drawer');
            closeBtn.onclick = () => this.closeDrawer();
            header.appendChild(closeBtn);

            drawer.appendChild(header);

            // Drawer content
            const content = this.dom.create('div', 'drawer-content');

            // Navigation items
            const navItems = [
                { icon: '💬', label: 'New Chat', action: () => this.triggerAction('newChat') },
                { icon: '📚', label: 'Chat History', action: () => this.triggerAction('chatHistory') },
                { icon: '🔍', label: 'Search', action: () => this.triggerAction('search') },
                { icon: '💎', label: 'Gems', action: () => this.triggerAction('gems') },
                { icon: '🎨', label: 'Theme', action: () => this.triggerAction('theme') },
                { icon: '⚙️', label: 'Settings', action: () => this.triggerAction('settings') }
            ];

            navItems.forEach(item => {
                const navItem = this.dom.create('button', 'drawer-nav-item');
                navItem.type = 'button';
                navItem.setAttribute('aria-label', item.label);

                const icon = this.dom.create('span', 'nav-item-icon');
                icon.textContent = item.icon;
                navItem.appendChild(icon);

                const label = this.dom.create('span', 'nav-item-label');
                label.textContent = item.label;
                navItem.appendChild(label);

                navItem.onclick = () => {
                    item.action();
                    this.closeDrawer();
                };

                content.appendChild(navItem);
            });

            drawer.appendChild(content);
            document.body.appendChild(drawer);

            // Add hamburger menu button to header
            this.addHamburgerButton();
        },

        /**
         * Adds hamburger menu button to header
         */
        addHamburgerButton() {
            const headerActions = this.dom.get('headerActions');
            if (!headerActions) return;

            const hamburgerBtn = this.dom.create('button', 'btn-icon mobile-only');
            hamburgerBtn.id = 'mobileHamburgerBtn';
            hamburgerBtn.textContent = '☰';
            hamburgerBtn.title = 'Open menu';
            hamburgerBtn.type = 'button';
            hamburgerBtn.setAttribute('aria-label', 'Open navigation menu');
            hamburgerBtn.onclick = () => this.openDrawer();

            // Insert at the beginning
            headerActions.insertBefore(hamburgerBtn, headerActions.firstChild);
        },

        /**
         * Sets up swipe gesture handlers
         */
        setupSwipeGestures() {
            // Swipe from left edge to open drawer
            document.addEventListener('touchstart', (e) => {
                this.touchStartX = e.changedTouches[0].screenX;
                this.touchStartY = e.changedTouches[0].screenY;
            }, { passive: true });

            document.addEventListener('touchend', (e) => {
                this.touchEndX = e.changedTouches[0].screenX;
                this.touchEndY = e.changedTouches[0].screenY;
                this.handleSwipeGesture();
            }, { passive: true });
        },

        /**
         * Handles swipe gestures
         */
        handleSwipeGesture() {
            const deltaX = this.touchEndX - this.touchStartX;
            const deltaY = this.touchEndY - this.touchStartY;

            // Horizontal swipe (more horizontal than vertical)
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                // Swipe right from left edge to open drawer
                if (deltaX > this.minSwipeDistance && this.touchStartX < 50) {
                    this.openDrawer();
                }
                // Swipe left to close drawer
                else if (deltaX < -this.minSwipeDistance && this.isDrawerOpen) {
                    this.closeDrawer();
                }
            }
            // Vertical swipe for bottom sheets
            else {
                // Swipe down to close bottom sheet
                if (deltaY > this.minSwipeDistance && this.isBottomSheetOpen) {
                    this.closeBottomSheet();
                }
            }
        },

        /**
         * Opens the mobile drawer
         */
        openDrawer() {
            console.log('[Mobile Navigation] Opening drawer');
            const drawer = this.dom.get('mobileDrawer');
            const overlay = this.dom.get('mobileDrawerOverlay');

            if (drawer && overlay) {
                drawer.classList.add('open');
                overlay.classList.add('active');
                this.isDrawerOpen = true;

                // Prevent body scroll
                document.body.style.overflow = 'hidden';
            }
        },

        /**
         * Closes the mobile drawer
         */
        closeDrawer() {
            console.log('[Mobile Navigation] Closing drawer');
            const drawer = this.dom.get('mobileDrawer');
            const overlay = this.dom.get('mobileDrawerOverlay');

            if (drawer && overlay) {
                drawer.classList.remove('open');
                overlay.classList.remove('active');
                this.isDrawerOpen = false;

                // Restore body scroll
                document.body.style.overflow = '';
            }
        },

        /**
         * Creates and shows a bottom sheet modal
         * @param {Object} options - Bottom sheet options
         * @param {string} options.title - Sheet title
         * @param {HTMLElement|string} options.content - Sheet content
         * @param {Array} options.actions - Array of action buttons
         */
        showBottomSheet(options = {}) {
            console.log('[Mobile Navigation] Showing bottom sheet');

            // Remove existing bottom sheet
            this.closeBottomSheet();

            // Create bottom sheet overlay
            const overlay = this.dom.create('div', 'bottom-sheet-overlay');
            overlay.id = 'bottomSheetOverlay';
            overlay.onclick = () => this.closeBottomSheet();

            // Create bottom sheet
            const sheet = this.dom.create('div', 'bottom-sheet');
            sheet.id = 'bottomSheet';
            sheet.setAttribute('role', 'dialog');
            sheet.setAttribute('aria-modal', 'true');
            sheet.setAttribute('aria-label', options.title || 'Bottom sheet');

            // Drag handle
            const handle = this.dom.create('div', 'bottom-sheet-handle');
            sheet.appendChild(handle);

            // Title (if provided)
            if (options.title) {
                const title = this.dom.create('h3', 'bottom-sheet-title');
                title.textContent = options.title;
                sheet.appendChild(title);
            }

            // Content
            const content = this.dom.create('div', 'bottom-sheet-content');
            if (typeof options.content === 'string') {
                // SECURITY: Sanitize HTML content to prevent XSS
                if (window.DOMPurify) {
                    content.innerHTML = window.DOMPurify.sanitize(options.content);
                } else if (window.DOMSanitizer) {
                    window.DOMSanitizer.setHTML(content, options.content);
                } else {
                    // Fallback: strip all HTML tags
                    content.textContent = options.content;
                }
            } else if (options.content instanceof HTMLElement) {
                content.appendChild(options.content);
            }
            sheet.appendChild(content);

            // Actions (if provided)
            if (options.actions && options.actions.length > 0) {
                const actionsContainer = this.dom.create('div', 'bottom-sheet-actions');

                options.actions.forEach(action => {
                    const btn = this.dom.create('button', `bottom-sheet-btn ${action.type || 'primary'}`);
                    btn.textContent = action.label;
                    btn.type = 'button';
                    btn.onclick = () => {
                        if (action.onClick) action.onClick();
                        if (action.closeOnClick !== false) this.closeBottomSheet();
                    };
                    actionsContainer.appendChild(btn);
                });

                sheet.appendChild(actionsContainer);
            }

            // Append to body
            document.body.appendChild(overlay);
            document.body.appendChild(sheet);

            // Animate in
            requestAnimationFrame(() => {
                overlay.classList.add('active');
                sheet.classList.add('open');
            });

            this.isBottomSheetOpen = true;
            this.currentBottomSheet = sheet;

            // Prevent body scroll
            document.body.style.overflow = 'hidden';
        },

        /**
         * Closes the bottom sheet
         */
        closeBottomSheet() {
            const sheet = this.dom.get('bottomSheet');
            const overlay = this.dom.get('bottomSheetOverlay');

            if (sheet && overlay) {
                sheet.classList.remove('open');
                overlay.classList.remove('active');

                setTimeout(() => {
                    sheet.remove();
                    overlay.remove();
                    this.isBottomSheetOpen = false;
                    this.currentBottomSheet = null;

                    // Restore body scroll
                    document.body.style.overflow = '';
                }, 300);
            }
        },

        /**
         * Sets up event handlers
         */
        setupEventHandlers() {
            // Listen for escape key to close drawer/bottom sheet
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    if (this.isBottomSheetOpen) {
                        this.closeBottomSheet();
                    } else if (this.isDrawerOpen) {
                        this.closeDrawer();
                    }
                }
            });

            // Example: Show bottom sheet for file picker on mobile
            this.events.subscribe('mobileFilePicker', (data) => {
                this.showBottomSheet({
                    title: 'Attach Files',
                    content: `
                        <div class="file-picker-options">
                            <button class="picker-option" id="pickCamera">
                                <span class="picker-icon">📷</span>
                                <span>Camera</span>
                            </button>
                            <button class="picker-option" id="pickGallery">
                                <span class="picker-icon">🖼️</span>
                                <span>Gallery</span>
                            </button>
                            <button class="picker-option" id="pickFiles">
                                <span class="picker-icon">📁</span>
                                <span>Files</span>
                            </button>
                        </div>
                    `,
                    actions: [
                        { label: 'Cancel', type: 'secondary' }
                    ]
                });
            });
        },

        /**
         * Triggers an action
         * @param {string} action - The action to trigger
         */
        triggerAction(action) {
            console.log('[Mobile Navigation] Triggering action:', action);

            switch(action) {
                case 'newChat':
                    const newChatBtn = this.dom.get('newChatBtn');
                    if (newChatBtn) newChatBtn.click();
                    break;
                case 'chatHistory':
                    const historyToggle = this.dom.get('chatHistoryToggle');
                    if (historyToggle) historyToggle.click();
                    break;
                case 'search':
                    const chatSearch = this.app.getModule('features/chat-search');
                    if (chatSearch) chatSearch.openSearch();
                    break;
                case 'gems':
                    const gemsBtn = this.dom.get('gemsBtn');
                    if (gemsBtn) gemsBtn.click();
                    break;
                case 'theme':
                    const themeToggle = this.dom.get('themeToggle');
                    if (themeToggle) themeToggle.click();
                    break;
                case 'settings':
                    const settingsBtn = this.dom.get('settingsBtn');
                    if (settingsBtn) settingsBtn.click();
                    break;
            }
        },

        /**
         * Public API to show bottom sheet
         * @param {Object} options - Bottom sheet options
         */
        openBottomSheet(options) {
            this.showBottomSheet(options);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mobile-navigation', mobileNavigation);
    }
})();
