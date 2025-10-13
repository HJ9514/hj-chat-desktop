// Secure MCP Client with Authentication
// This module extends the MCP functionality with proper security

(function() {
    const mcpSecure = {
        name: 'features/mcp-secure',
        
        init(app) {
            console.log('[MCP-Secure] Initializing secure MCP extensions');
            this.app = app;
            this.storage = app.getModule('storage');
            this.security = app.getModule('utils/security');
            
            // Patch the existing MCP module with security features
            this.patchMCPModule();
            
            return this;
        },
        
        patchMCPModule(retryCount = 0, maxRetries = 10) {
            const mcpModule = this.app.getModule('features/mcp-enhanced');
            if (!mcpModule) {
                if (retryCount < maxRetries) {
                    console.warn(`[MCP-Secure] MCP module not found, retrying (${retryCount + 1}/${maxRetries})`);
                    setTimeout(() => this.patchMCPModule(retryCount + 1, maxRetries), 100);
                } else {
                    console.error('[MCP-Secure] Failed to patch MCP module after max retries');
                }
                return;
            }
            
            // Store original methods
            const originalSpawn = mcpModule.spawnServerProcess;
            const originalConnect = mcpModule.connectServer;
            
            // Get or generate auth token
            this.authToken = this.getOrGenerateAuthToken();
            
            // Override spawnServerProcess to add authentication
            mcpModule.spawnServerProcess = async function(serverId) {
                const server = this.servers[serverId];
                const connection = this.connections[serverId];
                
                // Validate server configuration first
                if (!mcpModule.validateServerConfig(server)) {
                    throw new Error('Invalid server configuration');
                }
                
                // For browser environment, connect to MCP bridge service
                const bridgeUrl = server.bridgeUrl || 'ws://localhost:8765/mcp';
                
                return new Promise((resolve, reject) => {
                    try {
                        // Create WebSocket connection to MCP bridge
                        const ws = new WebSocket(bridgeUrl);
                        connection.websocket = ws;
                        connection.authenticated = false;
                        
                        // Set authentication timeout
                        const authTimeout = setTimeout(() => {
                            if (!connection.authenticated) {
                                ws.close();
                                reject(new Error('Authentication timeout'));
                            }
                        }, 5000);
                        
                        ws.onopen = () => {
                            console.log(`[MCP-Secure] WebSocket connected for ${server.name}`);

                            // Send authentication first
                            // Get token from module memory only (not sessionStorage/localStorage)
                            const authToken = mcpModule.authToken;

                            if (!authToken) {
                                console.error('[MCP-Secure] No authentication token available in memory');
                                ws.close();
                                reject(new Error('Authentication token required. Token must be set in memory.'));
                                return;
                            }

                            ws.send(JSON.stringify({
                                type: 'auth',
                                token: authToken
                            }));
                        };
                        
                        ws.onmessage = (event) => {
                            const message = JSON.parse(event.data);
                            
                            // Handle authentication response
                            if (message.type === 'auth-success') {
                                console.log('[MCP-Secure] Authentication successful');
                                clearTimeout(authTimeout);
                                connection.authenticated = true;
                                
                                // Now spawn the server after successful auth
                                ws.send(JSON.stringify({
                                    type: 'spawn',
                                    serverId,
                                    command: server.command,
                                    args: server.args || [],
                                    env: {} // Don't send sensitive env vars
                                }));
                                return;
                            }
                            
                            if (message.type === 'auth-error') {
                                clearTimeout(authTimeout);
                                console.error('[MCP-Secure] Authentication failed:', message.error);
                                ws.close();
                                reject(new Error('Authentication failed: ' + message.error));
                                return;
                            }
                            
                            if (message.type === 'spawn-success') {
                                connection.status = 'initializing';
                                resolve();
                            } else if (message.type === 'spawn-error') {
                                reject(new Error(message.error));
                            } else {
                                // Handle other messages
                                this.handleServerMessage(serverId, message);
                            }
                        };
                        
                        ws.onerror = (error) => {
                            console.error(`[MCP-Secure] WebSocket error for ${server.name}:`, error);
                            clearTimeout(authTimeout);
                            reject(error);
                        };
                        
                        ws.onclose = () => {
                            console.log(`[MCP-Secure] WebSocket closed for ${server.name}`);
                            clearTimeout(authTimeout);
                            connection.status = 'disconnected';
                            connection.authenticated = false;
                            this.updateServerUI(serverId, 'disconnected');
                        };
                        
                    } catch (error) {
                        console.error(`[MCP-Secure] Failed to create WebSocket for ${server.name}:`, error);
                        reject(error);
                    }
                });
            }.bind(mcpModule);
            
            // Add validation method
            mcpModule.validateServerConfig = function(server) {
                if (!server || typeof server !== 'object') {
                    console.error('[MCP-Secure] Invalid server object');
                    return false;
                }
                
                // Validate command
                const allowedCommands = ['npx', 'node'];
                if (!allowedCommands.includes(server.command)) {
                    console.error('[MCP-Secure] Command not in whitelist:', server.command);
                    return false;
                }
                
                // Validate args if using npx
                if (server.command === 'npx' && server.args) {
                    const allowedPackages = [
                        '@modelcontextprotocol/server-filesystem',
                        '@modelcontextprotocol/server-github',
                        '@modelcontextprotocol/server-memory',
                        '@modelcontextprotocol/server-postgres',
                        '@modelcontextprotocol/server-slack',
                        '@modelcontextprotocol/server-gdrive'
                    ];
                    
                    // Check if any arg is an allowed package
                    const hasValidPackage = server.args.some(arg => 
                        allowedPackages.some(pkg => arg.includes(pkg))
                    );
                    
                    if (!hasValidPackage) {
                        console.error('[MCP-Secure] No valid MCP package in args');
                        return false;
                    }
                }
                
                // Validate args for dangerous patterns
                if (server.args) {
                    for (const arg of server.args) {
                        if (typeof arg !== 'string') {
                            console.error('[MCP-Secure] Non-string argument found');
                            return false;
                        }
                        
                        // Check for dangerous patterns
                        if (/[;&|`$]/.test(arg)) {
                            console.error('[MCP-Secure] Dangerous characters in argument:', arg);
                            return false;
                        }
                        
                        // Check for directory traversal
                        if (arg.includes('..')) {
                            console.error('[MCP-Secure] Directory traversal detected:', arg);
                            return false;
                        }
                    }
                }
                
                return true;
            };
            
            // Store auth token on the module
            mcpModule.authToken = this.authToken;
            
            // Add method to update auth token
            mcpModule.updateAuthToken = function(newToken) {
                this.authToken = newToken;
                // Store in memory only for security - no sessionStorage or localStorage
                console.log('[MCP-Secure] Auth token updated (stored in memory only)');
            };
            
            console.log('[MCP-Secure] MCP module patched with security features');
        },
        
        getOrGenerateAuthToken() {
            // Check storage first
            let token = this.storage.get('mcp_auth_token');
            
            if (!token) {
                // Generate a secure token
                const array = new Uint8Array(32);
                crypto.getRandomValues(array);
                token = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
                
                // Store it
                this.storage.set('mcp_auth_token', token);
                console.log('[MCP-Secure] Generated new auth token');
            }
            
            return token;
        },
        
        // Method to show auth token to user for server configuration
        showAuthToken() {
            const token = this.authToken || this.getOrGenerateAuthToken();
            
            const modal = document.createElement('div');
            modal.className = 'mcp-modal';
            modal.innerHTML = `
                <div class="mcp-modal-content">
                    <h3>MCP Authentication Token</h3>
                    <p>Use this token when starting the MCP bridge server:</p>
                    <div style="background: #1a1a1a; padding: 10px; border-radius: 4px; margin: 10px 0;">
                        <code style="word-break: break-all; user-select: all;">${token}</code>
                    </div>
                    <p>Start the server with:</p>
                    <div style="background: #1a1a1a; padding: 10px; border-radius: 4px; margin: 10px 0;">
                        <code>MCP_AUTH_TOKEN="${token}" node mcp-bridge-server.js</code>
                    </div>
                    <button onclick="this.parentElement.parentElement.remove()">Close</button>
                </div>
            `;
            
            document.body.appendChild(modal);
        }
    };
    
    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mcp-secure', mcpSecure);
    }

    // Only expose secure API, not the entire module
    if (process.env.NODE_ENV === 'development') {
        // Limited debug interface (memory-only, no storage checks)
        window.mcpSecureDebug = {
            isInitialized: () => mcpSecure.initialized,
            hasToken: () => !!mcpSecure.authToken
        };
    }
})();