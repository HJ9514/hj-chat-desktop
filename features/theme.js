// Theme Module
// Manages night, day, and system theme modes

(function() {
    const theme = {
        name: 'features/theme',
        listeners: [],
        mediaQueryListener: null,

        modes: {
            night: {
                name: 'Night',
                icon: '🌙',
                class: 'theme-night'
            },
            day: {
                name: 'Day',
                icon: '☀️',
                class: 'theme-day'
            },
            system: {
                name: 'System',
                icon: '💻',
                class: 'theme-system'
            }
        },

        currentMode: 'night',
        systemPreference: null,

        init(app) {
            console.log('[Theme] Initializing theme module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');

            this.detectSystemPreference();
            this.loadSavedTheme();
            this.setupEventHandlers();
            this.applyTheme();
            this.createThemeMenu();

            return this;
        },

        detectSystemPreference() {
            // Check if user prefers dark mode
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
            this.systemPreference = prefersDark.matches ? 'night' : 'day';

            // Listen for system theme changes
            this.mediaQueryListener = (e) => {
                this.systemPreference = e.matches ? 'night' : 'day';
                if (this.currentMode === 'system') {
                    this.applyTheme();
                }
            };
            prefersDark.addEventListener('change', this.mediaQueryListener);

            console.log('[Theme] System preference:', this.systemPreference);
        },

        loadSavedTheme() {
            const saved = this.storage.get('theme_mode');
            if (saved && this.modes[saved]) {
                this.currentMode = saved;
            }
            console.log('[Theme] Loaded theme mode:', this.currentMode);
        },

        setupEventHandlers() {
            const themeToggle = this.dom.get('themeToggle');
            if (themeToggle) {
                console.log('[Theme] Setting up theme toggle handler');
                this.events.on(themeToggle, 'click', (e) => {
                    e.stopPropagation();
                    console.log('[Theme] Theme toggle clicked');
                    this.toggleThemeMenu();
                });
            } else {
                console.error('[Theme] Theme toggle button not found');
            }

            // Close menu when clicking outside
            this.outsideClickHandler = (e) => {
                const menu = document.getElementById('themeMenu');
                const toggle = document.getElementById('themeToggle');
                if (menu && !menu.contains(e.target) && e.target !== toggle) {
                    menu.classList.remove('open');
                }
            };
            document.addEventListener('click', this.outsideClickHandler);
            this.listeners.push({ element: document, event: 'click', handler: this.outsideClickHandler });

            // Subscribe to theme change events
            this.events.subscribe('themeChange', (mode) => {
                this.setTheme(mode);
            });
        },

        createThemeMenu() {
            console.log('[Theme] Creating theme menu');
            // Remove existing menu if any
            const existingMenu = document.getElementById('themeMenu');
            if (existingMenu) {
                existingMenu.remove();
            }

            // Create dropdown menu
            const menu = this.dom.create('div', 'theme-menu');
            menu.id = 'themeMenu';

            // Add title
            const title = this.dom.create('div', 'theme-menu-title');
            title.textContent = 'Theme Mode';
            menu.appendChild(title);

            // Add options
            Object.keys(this.modes).forEach(mode => {
                const option = this.dom.create('div', 'theme-menu-option');
                option.dataset.mode = mode;

                const icon = this.dom.create('span', 'theme-option-icon');
                icon.textContent = this.modes[mode].icon;

                const name = this.dom.create('span', 'theme-option-name');
                name.textContent = this.modes[mode].name;

                const check = this.dom.create('span', 'theme-option-check');
                check.textContent = '✓';

                option.appendChild(icon);
                option.appendChild(name);
                option.appendChild(check);

                if (mode === this.currentMode) {
                    option.classList.add('active');
                }

                this.events.on(option, 'click', () => {
                    this.setTheme(mode);
                    this.closeThemeMenu();
                });

                menu.appendChild(option);
            });

            // Add menu to header actions
            const themeToggle = document.getElementById('themeToggle');
            if (themeToggle && themeToggle.parentElement) {
                themeToggle.parentElement.appendChild(menu);
                console.log('[Theme] Theme menu appended to DOM');
            } else {
                console.error('[Theme] Could not append theme menu - themeToggle or parent not found');
            }
        },

        toggleThemeMenu() {
            const menu = document.getElementById('themeMenu');
            if (menu) {
                console.log('[Theme] Toggling theme menu');
                menu.classList.toggle('open');
            } else {
                console.error('[Theme] Theme menu not found');
            }
        },

        closeThemeMenu() {
            const menu = document.getElementById('themeMenu');
            if (menu) {
                menu.classList.remove('open');
            }
        },

        setTheme(mode) {
            if (!this.modes[mode]) {
                console.error('[Theme] Invalid theme mode:', mode);
                return;
            }

            this.currentMode = mode;
            this.storage.set('theme_mode', mode);
            this.applyTheme();
            this.updateUI();

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo(`Theme changed to ${this.modes[mode].name} mode`);
            }

            console.log('[Theme] Theme set to:', mode);
        },

        applyTheme() {
            const body = document.body;

            // Remove all theme classes
            Object.values(this.modes).forEach(mode => {
                body.classList.remove(mode.class);
            });

            // Apply appropriate theme
            let effectiveTheme = this.currentMode;
            if (this.currentMode === 'system') {
                effectiveTheme = this.systemPreference;
            }

            // Add theme class
            if (effectiveTheme === 'day') {
                body.classList.add('theme-day');
            } else {
                body.classList.add('theme-night');
            }

            // Update CSS variables
            this.updateCSSVariables(effectiveTheme);

            console.log('[Theme] Applied theme:', effectiveTheme);
        },

        updateCSSVariables(theme) {
            const root = document.documentElement;

            if (theme === 'day') {
                // Light theme colors
                root.style.setProperty('--bg-primary', '#ffffff');
                root.style.setProperty('--bg-secondary', '#f5f5f5');
                root.style.setProperty('--bg-tertiary', '#e0e0e0');
                root.style.setProperty('--border-color', '#d0d0d0');
                root.style.setProperty('--text-primary', '#1a1a1a');
                root.style.setProperty('--text-secondary', '#6a6a6a');

                // Keep accent colors the same
                root.style.setProperty('--accent-primary', '#3b82f6');
                root.style.setProperty('--accent-secondary', '#10b981');
                root.style.setProperty('--accent-error', '#ef4444');
                root.style.setProperty('--accent-purple', '#8b5cf6');
                root.style.setProperty('--accent-pink', '#ec4899');
            } else {
                // Dark theme colors (original)
                root.style.setProperty('--bg-primary', '#0a0a0a');
                root.style.setProperty('--bg-secondary', '#1a1a1a');
                root.style.setProperty('--bg-tertiary', '#2a2a2a');
                root.style.setProperty('--border-color', '#3a3a3a');
                root.style.setProperty('--text-primary', '#e0e0e0');
                root.style.setProperty('--text-secondary', '#a0a0a0');

                // Keep accent colors the same
                root.style.setProperty('--accent-primary', '#3b82f6');
                root.style.setProperty('--accent-secondary', '#10b981');
                root.style.setProperty('--accent-error', '#ef4444');
                root.style.setProperty('--accent-purple', '#8b5cf6');
                root.style.setProperty('--accent-pink', '#ec4899');
            }
        },

        updateUI() {
            // Update theme toggle button icon
            const themeToggle = document.getElementById('themeToggle');
            if (themeToggle) {
                themeToggle.textContent = this.modes[this.currentMode].icon;
                themeToggle.title = `Theme: ${this.modes[this.currentMode].name}`;
            }

            // Update menu active state
            const options = document.querySelectorAll('.theme-menu-option');
            options.forEach(option => {
                if (option.dataset.mode === this.currentMode) {
                    option.classList.add('active');
                } else {
                    option.classList.remove('active');
                }
            });
        },

        getCurrentTheme() {
            if (this.currentMode === 'system') {
                return this.systemPreference;
            }
            return this.currentMode;
        },

        getThemeMode() {
            return this.currentMode;
        },

        // Cleanup method for proper resource disposal
        cleanup() {
            console.log('[Theme] Cleaning up theme module');

            // Remove event listeners
            this.listeners.forEach(({ element, event, handler }) => {
                if (element && handler) {
                    element.removeEventListener(event, handler);
                }
            });
            this.listeners = [];

            // Remove media query listener
            if (this.mediaQueryListener) {
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
                prefersDark.removeEventListener('change', this.mediaQueryListener);
                this.mediaQueryListener = null;
            }

            // Remove theme menu from DOM
            const menu = document.getElementById('themeMenu');
            if (menu) {
                menu.remove();
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/theme', theme);
    }
})();