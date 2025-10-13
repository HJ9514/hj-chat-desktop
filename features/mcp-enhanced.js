// Enhanced MCP (Model Context Protocol) Implementation
// Compatible with Claude Desktop MCP specification

(function() {
    const mcpEnhanced = {
        name: 'features/mcp-enhanced',
        listeners: [],
        intervals: [],
        timeouts: [],

        // MCP Server configurations (like Claude Desktop)
        servers: {},

        // Active connections
        connections: {},

        // Available tools from all servers
        availableTools: {},

        // Resources from all servers
        availableResources: {},

        // Prompts from all servers
        availablePrompts: {},

        async init(app) {
            console.log('[MCP-Enhanced] Initializing enhanced MCP system');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');

            await this.loadConfiguration();
            this.setupEventHandlers();
            this.initializeServers();

            return this;
        },

        async loadConfiguration() {
            // Load MCP configuration from mcp-config.json file
            try {
                const response = await fetch('/mcp-config.json');
                if (response.ok) {
                    const config = await response.json();
                    if (config.servers) {
                        this.servers = config.servers;
                        console.log('[MCP-Enhanced] Loaded 13 servers from mcp-config.json');
                        return;
                    }
                }
            } catch (error) {
                console.warn('[MCP-Enhanced] Could not load mcp-config.json:', error);
            }

            // Fallback: check localStorage
            const savedConfig = this.storage.get('mcp_config');
            if (savedConfig) {
                this.servers = savedConfig;
            } else {
                // Default configuration (minimal set)
                this.servers = {
                    'filesystem': {
                        command: 'npx',
                        args: ['-y', '@modelcontextprotocol/server-filesystem', '/home/user'],
                        name: 'Filesystem',
                        icon: '📁',
                        enabled: false,
                        env: {}
                    },
                    'memory': {
                        command: 'npx',
                        args: ['-y', '@modelcontextprotocol/server-memory'],
                        name: 'Memory',
                        icon: '🧠',
                        enabled: false,
                        env: {}
                    }
                };
            }
        },

        setupEventHandlers() {
            // MCP Panel toggle
            const mcpBtn = document.getElementById('mcpToggle');
            if (mcpBtn) {
                mcpBtn.addEventListener('click', () => {
                    this.togglePanel();
                });
            }

            // MCP Toolbox button (Claude Desktop style)
            const mcpToolboxBtn = document.getElementById('mcpToolboxBtn');
            if (mcpToolboxBtn) {
                mcpToolboxBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleToolbox();
                });
            }

            // Close button
            const closeBtn = this.dom.get('mcpClose');
            if (closeBtn) {
                this.events.on(closeBtn, 'click', () => {
                    this.closePanel();
                });
            }

            // Close toolbox when clicking outside
            document.addEventListener('click', (e) => {
                const toolbox = document.getElementById('mcpToolbox');
                if (toolbox && !toolbox.contains(e.target) && e.target.id !== 'mcpToolboxBtn') {
                    toolbox.style.display = 'none';
                }
            });

            // Subscribe to MCP events
            this.events.subscribe('mcp:connect', (serverId) => {
                this.connectServer(serverId);
            });

            this.events.subscribe('mcp:disconnect', (serverId) => {
                this.disconnectServer(serverId);
            });

            this.events.subscribe('mcp:executeTool', (data) => {
                this.executeTool(data.serverId, data.toolName, data.args);
            });

            this.events.subscribe('mcp:getResource', (data) => {
                this.getResource(data.serverId, data.resourceUri);
            });
        },

        toggleToolbox() {
            let toolbox = document.getElementById('mcpToolbox');

            if (!toolbox) {
                // Create toolbox dropdown
                toolbox = document.createElement('div');
                toolbox.id = 'mcpToolbox';
                toolbox.className = 'mcp-toolbox-dropdown';
                document.querySelector('.input-wrapper').appendChild(toolbox);
            }

            if (toolbox.style.display === 'block') {
                toolbox.style.display = 'none';
            } else {
                this.renderToolbox(toolbox);
                toolbox.style.display = 'block';
            }
        },

        renderToolbox(toolbox) {
            const connectedServers = Object.keys(this.connections).filter(
                id => this.connections[id].status === 'connected'
            );

            // Update button indicator
            const toolboxBtn = document.getElementById('mcpToolboxBtn');
            if (toolboxBtn) {
                if (connectedServers.length > 0) {
                    toolboxBtn.classList.add('has-connections');
                } else {
                    toolboxBtn.classList.remove('has-connections');
                }
            }

            let html = `
                <div class="toolbox-header">
                    <span>🔧 Available MCP Tools</span>
                    <span class="toolbox-count">${connectedServers.length} connected</span>
                </div>
            `;

            if (connectedServers.length === 0) {
                html += `
                    <div class="toolbox-empty">
                        <p>No MCP servers connected</p>
                        <button class="toolbox-open-panel" onclick="document.getElementById('mcpToggle').click()">
                            Open MCP Panel
                        </button>
                    </div>
                `;
            } else {
                connectedServers.forEach(serverId => {
                    const server = this.servers[serverId];
                    const connection = this.connections[serverId];
                    const tools = connection.tools || {};
                    const toolCount = Object.keys(tools).length;

                    html += `
                        <div class="toolbox-server">
                            <div class="toolbox-server-header">
                                <span class="toolbox-server-icon">${server.icon || '🔧'}</span>
                                <span class="toolbox-server-name">${server.name}</span>
                                <span class="toolbox-tool-count">${toolCount} tools</span>
                            </div>
                            <div class="toolbox-tools">
                                ${Object.keys(tools).length > 0 ?
                                    Object.keys(tools).slice(0, 5).map(tool =>
                                        `<div class="toolbox-tool-item">• ${tool}</div>`
                                    ).join('') +
                                    (Object.keys(tools).length > 5 ?
                                        `<div class="toolbox-tool-more">+ ${Object.keys(tools).length - 5} more</div>` :
                                        ''
                                    )
                                    : '<div class="toolbox-no-tools">No tools available</div>'
                                }
                            </div>
                        </div>
                    `;
                });

                html += `
                    <div class="toolbox-footer">
                        <button class="toolbox-manage" onclick="document.getElementById('mcpToggle').click()">
                            Manage Servers
                        </button>
                    </div>
                `;
            }

            toolbox.innerHTML = html;
        },

        updateToolboxIndicator() {
            const toolboxBtn = document.getElementById('mcpToolboxBtn');
            if (!toolboxBtn) return;

            const connectedCount = Object.keys(this.connections).filter(
                id => this.connections[id].status === 'connected'
            ).length;

            if (connectedCount > 0) {
                toolboxBtn.classList.add('has-connections');
            } else {
                toolboxBtn.classList.remove('has-connections');
            }
        },

        initializeServers() {
            // Check which servers are enabled and connect to them
            Object.keys(this.servers).forEach(serverId => {
                if (this.servers[serverId].enabled) {
                    this.connectServer(serverId);
                }
            });
        },

        async connectServer(serverId) {
            const server = this.servers[serverId];
            if (!server) {
                console.error('[MCP] Unknown server:', serverId);
                return;
            }

            console.log(`[MCP] Connecting to ${server.name}...`);

            try {
                // Create connection object
                const connection = {
                    serverId,
                    status: 'connecting',
                    tools: {},
                    resources: {},
                    prompts: {},
                    process: null,
                    websocket: null,
                    messageQueue: [],
                    requestId: 0
                };

                this.connections[serverId] = connection;

                // Spawn the MCP server process via WebSocket bridge
                await this.spawnServerProcess(serverId);

                // Initialize MCP protocol handshake
                await this.initializeServerConnection(serverId);

                // Update UI
                this.updateServerUI(serverId, 'connected');

                // Notify
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess(`Connected to ${server.name}`);
                }

            } catch (error) {
                console.error(`[MCP] Failed to connect to ${server.name}:`, error);
                this.updateServerUI(serverId, 'error');
                // Clean up failed connection
                if (this.connections[serverId]) {
                    await this.disconnectServer(serverId);
                }
            }
        },

        async spawnServerProcess(serverId) {
            const server = this.servers[serverId];
            const connection = this.connections[serverId];

            // For browser environment, connect to MCP bridge service
            // This would typically be a local service or proxy that handles process spawning
            const bridgeUrl = server.bridgeUrl || 'ws://localhost:8765/mcp';

            return new Promise((resolve, reject) => {
                try {
                    // Create WebSocket connection to MCP bridge
                    const ws = new WebSocket(bridgeUrl);
                    connection.websocket = ws;

                    ws.onopen = () => {
                        console.log(`[MCP] WebSocket connected for ${server.name}`);

                        // Send spawn command to bridge
                        ws.send(JSON.stringify({
                            type: 'spawn',
                            serverId,
                            command: server.command,
                            args: server.args,
                            env: { ...process.env, ...server.env }
                        }));
                    };

                    ws.onmessage = (event) => {
                        const message = JSON.parse(event.data);
                        this.handleServerMessage(serverId, message);
                    };

                    ws.onerror = (error) => {
                        console.error(`[MCP] WebSocket error for ${server.name}:`, error);
                        reject(error);
                    };

                    ws.onclose = () => {
                        console.log(`[MCP] WebSocket closed for ${server.name}`);
                        connection.status = 'disconnected';
                        this.updateServerUI(serverId, 'disconnected');
                    };

                    // Wait for spawn confirmation
                    const spawnTimeout = setTimeout(() => {
                        reject(new Error('Spawn timeout'));
                    }, 10000);

                    const originalHandler = ws.onmessage;
                    ws.onmessage = (event) => {
                        const message = JSON.parse(event.data);
                        if (message.type === 'spawn-success') {
                            clearTimeout(spawnTimeout);
                            ws.onmessage = originalHandler;
                            connection.status = 'initializing';
                            resolve();
                        } else if (message.type === 'spawn-error') {
                            clearTimeout(spawnTimeout);
                            reject(new Error(message.error));
                        }
                    };

                } catch (error) {
                    console.error(`[MCP] Failed to create WebSocket for ${server.name}:`, error);
                    reject(error);
                }
            });
        },

        async initializeServerConnection(serverId) {
            // Send initialize request per MCP protocol
            const connection = this.connections[serverId];

            return new Promise((resolve, reject) => {
                const requestId = ++connection.requestId;

                // Send initialize request
                this.sendRequest(serverId, {
                    jsonrpc: '2.0',
                    method: 'initialize',
                    params: {
                        protocolVersion: '1.0',
                        capabilities: {
                            tools: true,
                            resources: true,
                            prompts: true
                        },
                        clientInfo: {
                            name: 'HJ Chat UI',
                            version: '1.0.0'
                        }
                    },
                    id: requestId
                });

                // Set up response handler
                const timeout = setTimeout(() => {
                    reject(new Error('Initialize timeout'));
                }, 10000);

                const checkResponse = (message) => {
                    if (message.id === requestId) {
                        clearTimeout(timeout);
                        if (message.result) {
                            // Store server capabilities
                            connection.tools = message.result.tools || {};
                            connection.resources = message.result.resources || {};
                            connection.prompts = message.result.prompts || {};
                            connection.status = 'connected';

                            // Send initialized notification
                            this.sendRequest(serverId, {
                                jsonrpc: '2.0',
                                method: 'initialized'
                            });

                            resolve();
                        } else if (message.error) {
                            reject(new Error(message.error.message));
                        }
                        return true;
                    }
                    return false;
                };

                // Store response handler
                if (!connection.responseHandlers) {
                    connection.responseHandlers = [];
                }
                connection.responseHandlers.push(checkResponse);
            });
        },

        handleServerMessage(serverId, message) {
            const connection = this.connections[serverId];
            if (!connection) return;

            console.log(`[MCP] Message from ${serverId}:`, message);

            // Handle JSON-RPC responses
            if (message.id !== undefined) {
                // This is a response to a request
                if (connection.responseHandlers) {
                    connection.responseHandlers = connection.responseHandlers.filter(
                        handler => !handler(message)
                    );
                }
            } else if (message.method) {
                // This is a notification or request from server
                this.handleServerNotification(serverId, message);
            }
        },

        handleServerNotification(serverId, message) {
            const connection = this.connections[serverId];

            switch (message.method) {
                case 'tools/list_changed':
                    // Re-fetch tools list
                    this.fetchTools(serverId);
                    break;
                case 'resources/list_changed':
                    // Re-fetch resources list
                    this.fetchResources(serverId);
                    break;
                case 'prompts/list_changed':
                    // Re-fetch prompts list
                    this.fetchPrompts(serverId);
                    break;
                case 'log':
                    console.log(`[MCP:${serverId}]`, message.params);
                    break;
                default:
                    console.warn(`[MCP] Unknown notification from ${serverId}:`, message);
            }
        },

        sendRequest(serverId, request) {
            const connection = this.connections[serverId];
            if (!connection || !connection.websocket) {
                throw new Error(`No connection to server ${serverId}`);
            }

            connection.websocket.send(JSON.stringify({
                type: 'mcp-message',
                message: request
            }));
        },

        async fetchTools(serverId) {
            const connection = this.connections[serverId];
            const requestId = ++connection.requestId;

            return new Promise((resolve, reject) => {
                this.sendRequest(serverId, {
                    jsonrpc: '2.0',
                    method: 'tools/list',
                    id: requestId
                });

                const timeout = setTimeout(() => {
                    reject(new Error('Fetch tools timeout'));
                }, 5000);

                const checkResponse = (message) => {
                    if (message.id === requestId) {
                        clearTimeout(timeout);
                        if (message.result) {
                            connection.tools = message.result.tools || {};
                            resolve(connection.tools);
                        } else if (message.error) {
                            reject(new Error(message.error.message));
                        }
                        return true;
                    }
                    return false;
                };

                connection.responseHandlers.push(checkResponse);
            });
        },

        async initializeServerConnection_OLD(serverId) {
            // Old simulation code - keeping for reference
            return new Promise((resolve) => {
                setTimeout(() => {
                    const connection = this.connections[serverId];

                    // Simulate discovered tools
                    if (serverId === 'filesystem') {
                        connection.tools = {
                            'read_file': {
                                description: 'Read contents of a file',
                                inputSchema: {
                                    type: 'object',
                                    properties: {
                                        path: { type: 'string' }
                                    }
                                }
                            },
                            'write_file': {
                                description: 'Write contents to a file',
                                inputSchema: {
                                    type: 'object',
                                    properties: {
                                        path: { type: 'string' },
                                        content: { type: 'string' }
                                    }
                                }
                            },
                            'list_directory': {
                                description: 'List files in a directory',
                                inputSchema: {
                                    type: 'object',
                                    properties: {
                                        path: { type: 'string' }
                                    }
                                }
                            }
                        };

                        connection.resources = {
                            'file:///*': {
                                description: 'Access to filesystem'
                            }
                        };
                    } else if (serverId === 'github') {
                        connection.tools = {
                            'search_repositories': {
                                description: 'Search GitHub repositories',
                                inputSchema: {
                                    type: 'object',
                                    properties: {
                                        query: { type: 'string' }
                                    }
                                }
                            },
                            'get_repository': {
                                description: 'Get repository details',
                                inputSchema: {
                                    type: 'object',
                                    properties: {
                                        owner: { type: 'string' },
                                        repo: { type: 'string' }
                                    }
                                }
                            }
                        };
                    }

                    connection.status = 'connected';

                    // Add tools to global available tools
                    Object.keys(connection.tools).forEach(toolName => {
                        this.availableTools[`${serverId}:${toolName}`] = {
                            server: serverId,
                            tool: toolName,
                            ...connection.tools[toolName]
                        };
                    });

                    // Update toolbox button indicator
                    this.updateToolboxIndicator();

                    resolve();
                }, 500);
            });
        },

        async disconnectServer(serverId) {
            const server = this.servers[serverId];
            const connection = this.connections[serverId];

            if (!connection) return;

            console.log(`[MCP] Disconnecting from ${server.name}...`);

            // Close WebSocket connection
            if (connection.websocket) {
                try {
                    // Send shutdown request
                    this.sendRequest(serverId, {
                        jsonrpc: '2.0',
                        method: 'shutdown',
                        id: ++connection.requestId
                    });

                    // Give server time to clean up
                    await new Promise(resolve => setTimeout(resolve, 500));

                    // Close WebSocket
                    connection.websocket.close();
                } catch (error) {
                    console.error(`[MCP] Error disconnecting ${serverId}:`, error);
                }
            }

            // Remove tools from available tools
            Object.keys(this.availableTools).forEach(key => {
                if (key.startsWith(`${serverId}:`)) {
                    delete this.availableTools[key];
                }
            });

            // Clean up connection
            delete this.connections[serverId];

            // Update UI
            this.updateServerUI(serverId, 'disconnected');

            // Update toolbox button indicator
            this.updateToolboxIndicator();

            // Notify
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo(`Disconnected from ${server.name}`);
            }
        },

        async executeTool(serverId, toolName, args) {
            const connection = this.connections[serverId];

            if (!connection || connection.status !== 'connected') {
                throw new Error(`Server ${serverId} is not connected`);
            }

            const tool = connection.tools[toolName];
            if (!tool) {
                throw new Error(`Tool ${toolName} not found on server ${serverId}`);
            }

            console.log(`[MCP] Executing ${serverId}:${toolName}`, args);

            // Execute tool via MCP protocol
            const requestId = ++connection.requestId;

            return new Promise((resolve, reject) => {
                // Send tool execution request
                this.sendRequest(serverId, {
                    jsonrpc: '2.0',
                    method: 'tools/call',
                    params: {
                        name: toolName,
                        arguments: args
                    },
                    id: requestId
                });

                // Set up response handler
                const timeout = setTimeout(() => {
                    reject(new Error('Tool execution timeout'));
                }, 30000); // 30 second timeout for tool execution

                const checkResponse = (message) => {
                    if (message.id === requestId) {
                        clearTimeout(timeout);
                        if (message.result) {
                            resolve(message.result);
                        } else if (message.error) {
                            reject(new Error(message.error.message));
                        }
                        return true;
                    }
                    return false;
                };

                if (!connection.responseHandlers) {
                    connection.responseHandlers = [];
                }
                connection.responseHandlers.push(checkResponse);
            });
        },

        async getResource(serverId, resourceUri) {
            const connection = this.connections[serverId];

            if (!connection || connection.status !== 'connected') {
                throw new Error(`Server ${serverId} is not connected`);
            }

            console.log(`[MCP] Getting resource ${resourceUri} from ${serverId}`);

            // Get resource via MCP protocol
            const requestId = ++connection.requestId;

            return new Promise((resolve, reject) => {
                // Send resource request
                this.sendRequest(serverId, {
                    jsonrpc: '2.0',
                    method: 'resources/read',
                    params: {
                        uri: resourceUri
                    },
                    id: requestId
                });

                // Set up response handler
                const timeout = setTimeout(() => {
                    reject(new Error('Resource fetch timeout'));
                }, 10000);

                const checkResponse = (message) => {
                    if (message.id === requestId) {
                        clearTimeout(timeout);
                        if (message.result) {
                            resolve(message.result);
                        } else if (message.error) {
                            reject(new Error(message.error.message));
                        }
                        return true;
                    }
                    return false;
                };

                if (!connection.responseHandlers) {
                    connection.responseHandlers = [];
                }
                connection.responseHandlers.push(checkResponse);
            });
        },

        togglePanel() {
            const panel = this.dom.get('mcpPanel');
            if (panel) {
                panel.classList.toggle('open');
                if (panel.classList.contains('open')) {
                    this.renderPanel();
                }
            }
        },

        closePanel() {
            const panel = this.dom.get('mcpPanel');
            if (panel) {
                panel.classList.remove('open');
            }
        },

        renderPanel() {
            const content = document.querySelector('.mcp-content');
            if (!content) return;

            // Clear content
            content.innerHTML = '';

            // Server list section
            const serverSection = this.dom.create('div', 'mcp-section');
            serverSection.innerHTML = '<h3>MCP Servers</h3>';

            Object.keys(this.servers).forEach(serverId => {
                const server = this.servers[serverId];
                const connection = this.connections[serverId];
                const isConnected = connection && connection.status === 'connected';
                const isEnabled = server.enabled !== false; // Default to enabled if not specified

                const serverItem = this.dom.create('div', 'mcp-server-item');
                // Add disabled class if server is disabled
                if (!isEnabled) {
                    serverItem.classList.add('server-disabled');
                }

                // Create server info section safely
                const serverInfo = document.createElement('div');
                serverInfo.className = 'server-info';

                const icon = document.createElement('span');
                icon.className = 'server-icon';
                icon.textContent = server.icon || '🔧'; // Safe from XSS

                const details = document.createElement('div');
                details.className = 'server-details';

                const name = document.createElement('div');
                name.className = 'server-name';
                name.textContent = server.name || 'Unknown'; // Safe from XSS

                // Add enabled/disabled badge
                const badge = document.createElement('span');
                badge.className = isEnabled ? 'server-enabled-badge' : 'server-disabled-badge';
                badge.textContent = isEnabled ? '✓ Enabled' : '⊘ Disabled';
                name.appendChild(document.createTextNode(' '));
                name.appendChild(badge);

                const command = document.createElement('div');
                command.className = 'server-command';
                command.textContent = `${server.command || ''} ${(server.args || []).join(' ')}`; // Safe from XSS

                details.appendChild(name);
                details.appendChild(command);
                serverInfo.appendChild(icon);
                serverInfo.appendChild(details);

                // Create server controls section safely
                const controls = document.createElement('div');
                controls.className = 'server-controls';

                const status = document.createElement('span');
                status.className = `server-status ${isConnected ? 'connected' : 'disconnected'}`;
                status.textContent = isConnected ? '● Connected' : '○ Disconnected';

                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'server-toggle';
                toggleBtn.dataset.server = serverId;
                toggleBtn.textContent = isConnected ? 'Disconnect' : 'Connect';

                // Disable button if server is disabled
                if (!isEnabled) {
                    toggleBtn.disabled = true;
                    toggleBtn.title = 'Enable server in mcp-config.json first';
                }

                controls.appendChild(status);
                controls.appendChild(toggleBtn);

                serverItem.appendChild(serverInfo);
                serverItem.appendChild(controls);

                // Add tools if connected
                if (isConnected && connection.tools) {
                    const toolsList = this.dom.create('div', 'server-tools');
                    toolsList.innerHTML = '<div class="tools-label">Available tools:</div>';

                    Object.keys(connection.tools).forEach(toolName => {
                        const toolItem = this.dom.create('div', 'tool-item');
                        toolItem.textContent = `• ${toolName}`;
                        toolsList.appendChild(toolItem);
                    });

                    serverItem.appendChild(toolsList);
                }

                serverSection.appendChild(serverItem);
            });

            content.appendChild(serverSection);

            // Add configuration section
            const configSection = this.dom.create('div', 'mcp-section');
            configSection.innerHTML = `
                <h3>Configuration</h3>
                <button class="mcp-config-btn" id="addServerBtn">+ Add Server</button>
                <button class="mcp-config-btn" id="editConfigBtn">Edit Configuration</button>
            `;
            content.appendChild(configSection);

            // Setup event handlers for dynamic content
            this.setupPanelEventHandlers();
        },

        setupPanelEventHandlers() {
            // Use event delegation for server toggle buttons
            // This ensures buttons work even after panel re-renders
            const panel = document.getElementById('mcpPanel');
            if (panel) {
                // Remove old listener if exists
                if (this.panelClickHandler) {
                    panel.removeEventListener('click', this.panelClickHandler);
                }

                // Create new handler
                this.panelClickHandler = (e) => {
                    // Handle server toggle buttons
                    if (e.target.classList.contains('server-toggle')) {
                        const serverId = e.target.dataset.server;
                        const connection = this.connections[serverId];

                        if (connection && connection.status === 'connected') {
                            this.disconnectServer(serverId);
                        } else {
                            this.servers[serverId].enabled = true;
                            this.connectServer(serverId);
                        }

                        // Re-render panel after state change
                        setTimeout(() => this.renderPanel(), 600);
                    }

                    // Handle add server button
                    if (e.target.id === 'addServerBtn') {
                        this.showAddServerDialog();
                    }

                    // Handle edit config button
                    if (e.target.id === 'editConfigBtn') {
                        this.showConfigEditor();
                    }
                };

                // Attach single delegated listener
                panel.addEventListener('click', this.panelClickHandler);
            }
        },

        showAddServerDialog() {
            // Create modal for adding new server
            const modal = this.dom.create('div', 'mcp-modal');
            modal.innerHTML = `
                <div class="mcp-modal-content">
                    <h3>Add MCP Server</h3>
                    <form id="addServerForm">
                        <div class="form-group">
                            <label>Server Name</label>
                            <input type="text" name="name" required>
                        </div>
                        <div class="form-group">
                            <label>Command</label>
                            <input type="text" name="command" value="npx" required>
                        </div>
                        <div class="form-group">
                            <label>Arguments (one per line)</label>
                            <textarea name="args" rows="3"></textarea>
                        </div>
                        <div class="form-group">
                            <label>Icon (emoji)</label>
                            <input type="text" name="icon" value="🔧" maxlength="2">
                        </div>
                        <div class="form-buttons">
                            <button type="submit">Add Server</button>
                            <button type="button" id="cancelAddServer">Cancel</button>
                        </div>
                    </form>
                </div>
            `;

            document.body.appendChild(modal);

            // Handle form submission
            document.getElementById('addServerForm').addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const serverId = formData.get('name').toLowerCase().replace(/\s+/g, '-');

                this.servers[serverId] = {
                    name: formData.get('name'),
                    command: formData.get('command'),
                    args: formData.get('args').split('\n').filter(arg => arg.trim()),
                    icon: formData.get('icon') || '🔧',
                    enabled: false,
                    env: {}
                };

                this.saveConfiguration();
                modal.remove();
                this.renderPanel();
            });

            // Handle cancel
            document.getElementById('cancelAddServer').addEventListener('click', () => {
                modal.remove();
            });
        },

        showConfigEditor() {
            // Show JSON editor for configuration
            const modal = this.dom.create('div', 'mcp-modal');
            modal.innerHTML = `
                <div class="mcp-modal-content large">
                    <h3>MCP Configuration</h3>
                    <textarea id="configEditor" rows="20">${JSON.stringify(this.servers, null, 2)}</textarea>
                    <div class="form-buttons">
                        <button id="saveConfig">Save Configuration</button>
                        <button id="cancelConfig">Cancel</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            document.getElementById('saveConfig').addEventListener('click', () => {
                try {
                    const config = JSON.parse(document.getElementById('configEditor').value);
                    this.servers = config;
                    this.saveConfiguration();
                    modal.remove();
                    this.renderPanel();

                    const notifications = this.app.getModule('ui/notifications');
                    if (notifications) {
                        notifications.showSuccess('Configuration saved');
                    }
                } catch (error) {
                    alert('Invalid JSON configuration');
                }
            });

            document.getElementById('cancelConfig').addEventListener('click', () => {
                modal.remove();
            });
        },

        updateServerUI(serverId, status) {
            // Update server item in panel if open
            const serverToggle = document.querySelector(`.server-toggle[data-server="${serverId}"]`);
            if (serverToggle) {
                if (status === 'connected') {
                    serverToggle.textContent = 'Disconnect';
                } else {
                    serverToggle.textContent = 'Connect';
                }
            }
        },

        saveConfiguration() {
            this.storage.set('mcp_config', this.servers);
        },

        // API methods for chat integration
        getAvailableTools() {
            return this.availableTools;
        },

        async callTool(fullToolName, args) {
            const [serverId, toolName] = fullToolName.split(':');
            return this.executeTool(serverId, toolName, args);
        },

        getConnectedServers() {
            return Object.keys(this.connections)
                .filter(id => this.connections[id].status === 'connected')
                .map(id => ({
                    id,
                    name: this.servers[id].name,
                    tools: Object.keys(this.connections[id].tools || {})
                }));
        },

        // Track event listener for cleanup
        addTrackedListener(element, event, handler) {
            if (element && handler) {
                element.addEventListener(event, handler);
                this.listeners.push({ element, event, handler });
            }
        },

        // Cleanup method for proper resource disposal
        cleanup() {
            console.log('[MCP-Enhanced] Cleaning up resources');

            // Remove all event listeners
            this.listeners.forEach(({ element, event, handler }) => {
                if (element && handler) {
                    element.removeEventListener(event, handler);
                }
            });
            this.listeners = [];

            // Clear all intervals
            this.intervals.forEach(id => clearInterval(id));
            this.intervals = [];

            // Clear all timeouts
            this.timeouts.forEach(id => clearTimeout(id));
            this.timeouts = [];

            // Disconnect all servers
            Object.keys(this.connections).forEach(serverId => {
                if (this.connections[serverId]) {
                    this.disconnectServer(serverId);
                }
            });

            // Clear connections
            this.connections = {};
            this.availableTools = {};
            this.availableResources = {};
            this.availablePrompts = {};

            // Save current configuration
            this.saveConfiguration();
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mcp-enhanced', mcpEnhanced);
    }
})();