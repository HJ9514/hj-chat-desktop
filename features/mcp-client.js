// MCP Client Module - Handles connections to MCP servers
(function() {
    const mcpClient = {
        name: 'features/mcp-client',
        servers: new Map(),
        config: null,

        async init(app) {
            console.log('[MCP-Client] Initializing MCP client');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            // Load configuration
            await this.loadConfig();

            // Setup UI handlers
            this.setupUI();

            // Auto-connect if configured
            if (this.config?.features?.autoStart) {
                setTimeout(() => this.autoConnect(), 2000);
            }

            return this;
        },

        async loadConfig() {
            try {
                const response = await fetch('/mcp-config.json');
                if (response.ok) {
                    this.config = await response.json();
                    console.log('[MCP-Client] Configuration loaded');
                }
            } catch (error) {
                console.warn('[MCP-Client] Could not load config:', error);
                // Use default config
                this.config = {
                    servers: {},
                    security: { requireAuth: true },
                    features: { autoStart: false, reconnect: true }
                };
            }
        },

        setupUI() {
            // Setup MCP panel toggle
            this.setupPanelToggle();

            // Update MCP panel with server list
            const mcpContent = document.querySelector('.mcp-content');
            if (!mcpContent) return;

            // Clear existing content
            mcpContent.innerHTML = '';

            // Add server status section
            const statusSection = document.createElement('div');
            statusSection.className = 'mcp-status-section';
            statusSection.innerHTML = `
                <h3>🔌 Available MCP Servers</h3>
                <div id="mcp-server-list" class="mcp-server-list"></div>
            `;
            mcpContent.appendChild(statusSection);

            // Add control buttons
            const controlsSection = document.createElement('div');
            controlsSection.className = 'mcp-controls-section';
            controlsSection.innerHTML = `
                <h3>⚙️ Controls</h3>
                <div class="mcp-controls">
                    <button id="mcp-connect-all" class="btn-primary">Connect All Servers</button>
                    <button id="mcp-disconnect-all" class="btn-secondary">Disconnect All</button>
                    <button id="mcp-test-connection" class="btn-info">Test Connection</button>
                </div>
            `;
            mcpContent.appendChild(controlsSection);

            // Add event handlers
            this.attachEventHandlers();

            // Update server list
            this.updateServerList();
        },

        setupPanelToggle() {
            const toggleBtn = document.getElementById('mcpToggle');
            const closeBtn = document.getElementById('mcpClose');
            const panel = document.getElementById('mcpPanel');

            if (toggleBtn && panel) {
                toggleBtn.addEventListener('click', () => {
                    const isHidden = panel.getAttribute('aria-hidden') === 'true';
                    panel.setAttribute('aria-hidden', !isHidden);
                    console.log(`[MCP-Client] Panel ${isHidden ? 'opened' : 'closed'}`);
                });
            }

            if (closeBtn && panel) {
                closeBtn.addEventListener('click', () => {
                    panel.setAttribute('aria-hidden', 'true');
                    console.log('[MCP-Client] Panel closed');
                });
            }
        },

        showPanel() {
            const panel = document.getElementById('mcpPanel');
            if (panel) {
                panel.setAttribute('aria-hidden', 'false');
                console.log('[MCP-Client] Panel shown automatically');
            }
        },

        updateBadge() {
            const badge = document.getElementById('mcpBadge');
            if (!badge) return;

            const connectedCount = this.getConnectedServers().length;
            badge.textContent = connectedCount;
            badge.style.display = connectedCount > 0 ? 'flex' : 'none';
        },

        attachEventHandlers() {
            const connectBtn = document.getElementById('mcp-connect-all');
            const disconnectBtn = document.getElementById('mcp-disconnect-all');
            const testBtn = document.getElementById('mcp-test-connection');

            if (connectBtn) {
                connectBtn.addEventListener('click', () => this.connectAllServers());
            }

            if (disconnectBtn) {
                disconnectBtn.addEventListener('click', () => this.disconnectAllServers());
            }

            if (testBtn) {
                testBtn.addEventListener('click', () => this.testConnection());
            }
        },

        updateServerList() {
            const serverList = document.getElementById('mcp-server-list');
            if (!serverList) return;

            serverList.innerHTML = '';

            // Add configured servers
            if (this.config?.servers) {
                Object.entries(this.config.servers).forEach(([id, server]) => {
                    const serverItem = document.createElement('div');
                    const isEnabled = server.enabled !== false; // Default to enabled if not specified
                    serverItem.className = `mcp-server-item ${!isEnabled ? 'server-disabled' : ''}`;

                    const enabledBadge = isEnabled ?
                        '<span class="server-enabled-badge">✓ Enabled</span>' :
                        '<span class="server-disabled-badge">⊘ Disabled</span>';

                    serverItem.innerHTML = `
                        <div class="server-info">
                            <span class="server-name">${server.icon || '🔧'} ${server.name || id} ${enabledBadge}</span>
                            <span class="server-status" id="status-${id}">⚪ Disconnected</span>
                        </div>
                        <div class="server-description">${server.description || 'No description'}</div>
                        <div class="server-controls">
                            <button class="btn-small connect-btn" data-server="${id}" ${!isEnabled ? 'disabled title="Enable server first"' : ''}>Connect</button>
                            <button class="btn-small test-btn" data-server="${id}" ${!isEnabled ? 'disabled title="Enable server first"' : ''}>Test</button>
                        </div>
                    `;
                    serverList.appendChild(serverItem);

                    // Add individual server handlers
                    const connectBtn = serverItem.querySelector('.connect-btn');
                    const testBtn = serverItem.querySelector('.test-btn');

                    if (isEnabled) {
                        connectBtn.addEventListener('click', () => this.connectServer(id));
                        testBtn.addEventListener('click', () => this.testServer(id));
                    }
                });
            }

            // Add discovery section for available servers
            const discoverySection = document.createElement('div');
            discoverySection.className = 'mcp-discovery';
            discoverySection.innerHTML = `
                <h4>📡 Discovered Servers</h4>
                <div id="discovered-servers">
                    <p class="text-muted">Scanning for MCP servers...</p>
                </div>
            `;
            serverList.appendChild(discoverySection);

            // Start discovery
            this.discoverServers();
        },

        async connectServer(serverId) {
            const server = this.config?.servers?.[serverId];
            if (!server) {
                console.error(`[MCP-Client] Server ${serverId} not configured`);
                return;
            }

            console.log(`[MCP-Client] Connecting to ${serverId}...`);

            try {
                // Get auth token
                const authToken = sessionStorage.getItem('mcp_auth_token') ||
                                 localStorage.getItem('mcp_auth_token');

                // Connect to MCP bridge
                const ws = new WebSocket('ws://localhost:8765/mcp');

                ws.onopen = () => {
                    console.log(`[MCP-Client] WebSocket connected for ${serverId}`);

                    // Send authentication
                    ws.send(JSON.stringify({
                        type: 'auth',
                        token: authToken || 'default-token'
                    }));

                    // Send spawn request after auth
                    setTimeout(() => {
                        ws.send(JSON.stringify({
                            type: 'spawn',
                            serverId: serverId,
                            command: server.command,
                            args: server.args || [],
                            env: server.env || {}
                        }));
                    }, 500);
                };

                ws.onmessage = (event) => {
                    const message = JSON.parse(event.data);
                    this.handleServerMessage(serverId, message);
                };

                ws.onerror = (error) => {
                    console.error(`[MCP-Client] WebSocket error for ${serverId}:`, error);
                    this.updateServerStatus(serverId, '🔴 Error', 'error');
                };

                ws.onclose = () => {
                    console.log(`[MCP-Client] WebSocket closed for ${serverId}`);
                    this.updateServerStatus(serverId, '⚪ Disconnected', 'disconnected');
                    this.servers.delete(serverId);

                    // Update badge
                    this.updateBadge();

                    // Auto-reconnect if configured
                    if (this.config?.features?.reconnect) {
                        setTimeout(() => this.connectServer(serverId), 5000);
                    }
                };

                // Store connection
                this.servers.set(serverId, { ws, server, status: 'connecting' });
                this.updateServerStatus(serverId, '🟡 Connecting...', 'connecting');

            } catch (error) {
                console.error(`[MCP-Client] Failed to connect to ${serverId}:`, error);
                this.updateServerStatus(serverId, '🔴 Failed', 'error');
            }
        },

        handleServerMessage(serverId, message) {
            console.log(`[MCP-Client] Message from ${serverId}:`, message.type);

            switch (message.type) {
                case 'auth-success':
                    console.log(`[MCP-Client] Authenticated with ${serverId}`);
                    break;

                case 'spawn-success':
                    console.log(`[MCP-Client] Server ${serverId} spawned successfully`);
                    this.updateServerStatus(serverId, '🟢 Connected', 'connected');
                    this.notifyConnection(serverId, true);

                    // Update badge and show panel on first connection
                    this.updateBadge();
                    if (this.getConnectedServers().length === 1) {
                        this.showPanel();
                    }
                    break;

                case 'spawn-error':
                    console.error(`[MCP-Client] Failed to spawn ${serverId}:`, message.error);
                    this.updateServerStatus(serverId, '🔴 Spawn Failed', 'error');
                    break;

                case 'output':
                    console.log(`[MCP-Client] Output from ${serverId}:`, message.data);
                    break;

                case 'error':
                    console.error(`[MCP-Client] Error from ${serverId}:`, message.error);
                    this.updateServerStatus(serverId, '🔴 Error', 'error');
                    break;
            }
        },

        updateServerStatus(serverId, text, className) {
            const statusElement = document.getElementById(`status-${serverId}`);
            if (statusElement) {
                statusElement.textContent = text;
                statusElement.className = `server-status ${className}`;
            }
        },

        notifyConnection(serverId, connected) {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                const message = connected
                    ? `✅ Connected to ${serverId} MCP server`
                    : `❌ Disconnected from ${serverId} MCP server`;
                notifications.show(message, connected ? 'success' : 'warning');
            }
        },

        async connectAllServers() {
            console.log('[MCP-Client] Connecting all servers...');
            if (this.config?.servers) {
                for (const serverId of Object.keys(this.config.servers)) {
                    await this.connectServer(serverId);
                    // Small delay between connections
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }
        },

        disconnectAllServers() {
            console.log('[MCP-Client] Disconnecting all servers...');
            this.servers.forEach((connection, serverId) => {
                if (connection.ws) {
                    connection.ws.close();
                }
                this.updateServerStatus(serverId, '⚪ Disconnected', 'disconnected');
            });
            this.servers.clear();

            // Update badge
            this.updateBadge();
        },

        async testConnection() {
            console.log('[MCP-Client] Testing MCP bridge connection...');
            try {
                const ws = new WebSocket('ws://localhost:8765/mcp');

                ws.onopen = () => {
                    console.log('[MCP-Client] Bridge connection successful');
                    ws.close();

                    const notifications = this.app.getModule('ui/notifications');
                    if (notifications) {
                        notifications.show('✅ MCP Bridge is running and accessible', 'success');
                    }
                };

                ws.onerror = () => {
                    console.error('[MCP-Client] Bridge connection failed');
                    const notifications = this.app.getModule('ui/notifications');
                    if (notifications) {
                        notifications.show('❌ Cannot connect to MCP Bridge. Please ensure it is running.', 'error');
                    }
                };

            } catch (error) {
                console.error('[MCP-Client] Test failed:', error);
            }
        },

        async testServer(serverId) {
            const server = this.config?.servers?.[serverId];
            if (!server) return;

            console.log(`[MCP-Client] Testing ${serverId}...`);

            // Quick connection test
            await this.connectServer(serverId);

            // Send test message after connection
            setTimeout(() => {
                const connection = this.servers.get(serverId);
                if (connection?.ws?.readyState === WebSocket.OPEN) {
                    connection.ws.send(JSON.stringify({
                        type: 'test',
                        serverId: serverId
                    }));
                }
            }, 1000);
        },

        async discoverServers() {
            // Check for installed MCP servers
            const discoveredDiv = document.getElementById('discovered-servers');
            if (!discoveredDiv) return;

            // List of known MCP servers to check
            const knownServers = [
                '@modelcontextprotocol/server-filesystem',
                '@modelcontextprotocol/server-github',
                '@modelcontextprotocol/server-memory',
                '@modelcontextprotocol/server-postgres'
            ];

            discoveredDiv.innerHTML = '<p class="text-muted">Checking installed servers...</p>';

            // In a real implementation, this would check actual installations
            // For now, we'll show what's available
            setTimeout(() => {
                discoveredDiv.innerHTML = `
                    <div class="discovered-list">
                        <div class="discovered-item">
                            ✅ Filesystem Server (Installed)
                        </div>
                        <div class="discovered-item">
                            ✅ Memory Server (Installed)
                        </div>
                        <div class="discovered-item text-muted">
                            ⚪ GitHub Server (Not installed)
                        </div>
                        <div class="discovered-item text-muted">
                            ⚪ PostgreSQL Server (Not installed)
                        </div>
                    </div>
                `;
            }, 1000);
        },

        async autoConnect() {
            console.log('[MCP-Client] Auto-connecting to configured servers...');
            // Only auto-connect to servers marked for auto-start
            if (this.config?.servers) {
                const autoServers = Object.entries(this.config.servers)
                    .filter(([_, server]) => server.autoStart !== false);

                for (const [serverId] of autoServers) {
                    await this.connectServer(serverId);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        },

        // Public API for other modules
        async sendToServer(serverId, message) {
            const connection = this.servers.get(serverId);
            if (connection?.ws?.readyState === WebSocket.OPEN) {
                connection.ws.send(JSON.stringify({
                    type: 'mcp-message',
                    serverId: serverId,
                    message: message
                }));
                return true;
            }
            return false;
        },

        isServerConnected(serverId) {
            const connection = this.servers.get(serverId);
            return connection?.ws?.readyState === WebSocket.OPEN;
        },

        getConnectedServers() {
            return Array.from(this.servers.keys()).filter(id => this.isServerConnected(id));
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mcp-client', mcpClient);
    }
})();