// Configuration Module
// All app configuration and settings

(function() {
    const config = {
        name: 'config',

        api: {
            // Check URL params, then localStorage, then environment-based default
            baseUrl: (function() {
                const urlParams = new URLSearchParams(window.location.search);
                const paramUrl = urlParams.get('hj_chat_url');
                const storedUrl = localStorage.getItem('hj_chat_base_url');
                
                // Smart default based on current environment
                const getDefaultUrl = () => {
                    // If running locally, use localhost
                    if (window.location.hostname === 'localhost' || 
                        window.location.hostname === '127.0.0.1') {
                        return 'http://localhost:11434';
                    }
                    // If running on a network, try same host
                    if (window.location.protocol === 'file:') {
                        // File protocol, use localhost
                        return 'http://localhost:11434';
                    }
                    // Otherwise use same host as the app
                    return `${window.location.protocol}//${window.location.hostname}:11434`;
                };
                
                return paramUrl || storedUrl || getDefaultUrl();
            })(),
            timeout: 30000,
            retryAttempts: 3,
            // Allow runtime configuration
            setBaseUrl(url) {
                this.baseUrl = url;
                localStorage.setItem('hj_chat_base_url', url);
                console.log('[Config] API URL updated to:', url);
            }
        },

        ui: {
            maxMessages: 100,
            typingDelay: 1000,
            animationDuration: 300,
            theme: 'dark',
            notificationDuration: 3000,
            errorNotificationDuration: 5000,
            autosaveInterval: 30000,
            draftSaveDelay: 5000
        },

        storage: {
            prefix: 'hj_chat_',
            maxSize: 5 * 1024 * 1024, // 5MB
            compression: true,
            maxFileSize: 10 * 1024 * 1024, // 10MB max file size
            allowedFileTypes: ['image/*', 'text/*', 'application/pdf', 'application/json']
        },

        features: {
            enableVoice: true,
            enableGems: true,
            enableMCP: false,
            enableExport: true
        },

        defaults: {
            model: 'llama2',
            temperature: 0.7,
            maxTokens: 2048
        },

        init(app) {
            console.log('[Config] Initializing configuration');
            app.config = this;
            return this;
        },

        get(key) {
            const keys = key.split('.');
            let value = this;
            for (const k of keys) {
                value = value[k];
                if (value === undefined) return null;
            }
            return value;
        },

        set(key, value) {
            const keys = key.split('.');
            let obj = this;
            for (let i = 0; i < keys.length - 1; i++) {
                if (!obj[keys[i]]) obj[keys[i]] = {};
                obj = obj[keys[i]];
            }
            obj[keys[keys.length - 1]] = value;
            return value;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('config', config);
    }
})();