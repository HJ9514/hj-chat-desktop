// MCP Auth Configuration Loader
(function() {
    const mcpAuthLoader = {
        name: 'features/mcp-auth-loader',
        authConfig: null,

        async init(app) {
            console.log('[MCP-Auth-Loader] Initializing authentication loader');
            this.app = app;

            // Load authentication configuration
            await this.loadAuthConfig();

            // Token is stored in memory only (this.authConfig) for security
            if (this.authConfig && this.authConfig.authToken) {
                console.log('[MCP-Auth-Loader] Authentication token loaded (stored in memory only)');
            }

            return this;
        },

        async loadAuthConfig() {
            try {
                // Fetch the auth config file
                const response = await fetch('/mcp-auth-config.json');
                if (response.ok) {
                    this.authConfig = await response.json();
                    console.log('[MCP-Auth-Loader] Authentication configuration loaded successfully');
                } else {
                    console.warn('[MCP-Auth-Loader] Could not load auth config, generating secure tokens');
                    // Generate cryptographically secure random tokens
                    this.authConfig = {
                        authToken: this.generateSecureToken(),
                        sessionSecret: this.generateSecureToken()
                    };
                }
            } catch (error) {
                console.error('[MCP-Auth-Loader] Error loading auth config:', error);
                // Generate secure fallback tokens instead of hardcoded ones
                this.authConfig = {
                    authToken: this.generateSecureToken(),
                    sessionSecret: this.generateSecureToken()
                };
            }
        },

        // Generate cryptographically secure random token
        generateSecureToken() {
            const array = new Uint8Array(32);
            crypto.getRandomValues(array);
            return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
        },

        getAuthToken() {
            // Return token from memory only (no sessionStorage/localStorage)
            return this.authConfig?.authToken;
        },

        getSessionSecret() {
            return this.authConfig?.sessionSecret;
        },

        getSecurityConfig() {
            return this.authConfig?.security || {
                maxFailedAttempts: 5,
                lockoutDuration: 900000,
                tokenExpiry: 3600000,
                maxConnectionsPerIP: 5,
                rateLimitWindow: 60000,
                rateLimitMaxRequests: 50
            };
        }
    };

    // Register module with high priority so it loads before MCP modules
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mcp-auth-loader', mcpAuthLoader);
    }

    // Make available globally for other modules
    window.MCPAuthLoader = mcpAuthLoader;
})();