// Core Application Module
// Main application controller and initialization

window.OllamaApp = {
    version: '2.0.0',
    modules: {},
    config: {},
    state: {
        initialized: false,
        currentChatId: null,
        isProcessing: false,
        attachedFiles: [],
        chatHistory: []
    },

    // Initialize the application
    async init() {
        console.log(`[App] Initializing OllamaChat v${this.version}...`);

        try {
            // Load configuration
            await this.loadModule('config');

            // Initialize core modules in order
            await this.loadModule('dom');
            
            // Check if DOM validation passed
            const dom = this.getModule('dom');
            if (dom && !dom.validateElements()) {
                throw new Error('Critical DOM elements missing - cannot continue');
            }
            
            await this.loadModule('events');
            await this.loadModule('storage');

            // Initialize UI modules
            await this.loadModule('ui/messages');
            await this.loadModule('ui/sidebar');
            await this.loadModule('ui/input');

            // Initialize features
            await this.loadModule('features/chat');
            await this.loadModule('features/gems');

            // Initialize services
            await this.loadModule('services/api');

            this.state.initialized = true;
            console.log('[App] Initialization complete');

            // Dispatch ready event
            window.dispatchEvent(new CustomEvent('ollamaReady', { detail: this }));

            return true;
        } catch (error) {
            console.error('[App] Initialization failed:', error);
            this.showError('Failed to initialize app: ' + error.message);
            return false;
        }
    },

    // Dynamic module loader with timeout
    async loadModule(moduleName, timeout = 5000) {
        console.log(`[App] Loading module: ${moduleName}`);

        if (this.modules[moduleName]) {
            console.log(`[App] Module ${moduleName} already loaded`);
            return this.modules[moduleName];
        }

        // Module will register itself when loaded
        return new Promise((resolve, reject) => {
            // Set timeout to prevent hanging
            const timeoutId = setTimeout(() => {
                console.error(`[App] Module ${moduleName} load timeout`);
                if (this.moduleResolvers && this.moduleResolvers[moduleName]) {
                    delete this.moduleResolvers[moduleName];
                }
                reject(new Error(`Module ${moduleName} failed to load within ${timeout}ms`));
            }, timeout);

            // Modules will call registerModule when ready
            this.moduleResolvers = this.moduleResolvers || {};
            this.moduleResolvers[moduleName] = (module) => {
                clearTimeout(timeoutId);
                resolve(module);
            };
        });
    },

    // Register a module
    async registerModule(name, module) {
        console.log(`[App] Registering module: ${name}`);
        this.modules[name] = module;

        // Initialize if it has an init method
        if (module.init && typeof module.init === 'function') {
            await module.init(this);
        }

        // Resolve promise if waiting
        if (this.moduleResolvers && this.moduleResolvers[name]) {
            this.moduleResolvers[name](module);
            delete this.moduleResolvers[name]; // Clean up to prevent memory leak
        }

        return module;
    },

    // Get a registered module
    getModule(name) {
        return this.modules[name];
    },

    // Show error to user
    showError(message) {
        console.error('[App]', message);
        if (this.modules['ui/notifications']) {
            this.modules['ui/notifications'].showError(message);
        } else {
            alert(message);
        }
    },

    // Check application status
    checkStatus() {
        console.log('=== Application Status ===');
        console.log('Version:', this.version);
        console.log('Initialized:', this.state.initialized);
        console.log('Modules loaded:', Object.keys(this.modules).length);
        console.log('Modules:', Object.keys(this.modules));
        return this.state;
    }
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => OllamaApp.init());
} else {
    setTimeout(() => OllamaApp.init(), 0);
}

// Make globally accessible
window.app = window.OllamaApp;