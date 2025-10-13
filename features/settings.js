/**
 * Settings Feature Module
 * Handles application settings UI and configuration with Claude-style interface.
 * @module features/settings
 */

(function() {
    const settings = {
        name: 'features/settings',
        currentPanel: 'general',

        /**
         * Initializes the settings module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Settings] Initializing settings module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');
            this.setupEventHandlers();
            this.loadSettings();
            return this;
        },

        /**
         * Sets up all event handlers for the settings module
         */
        setupEventHandlers() {
            // Settings button click
            const settingsBtn = this.dom.get('settingsBtn');
            if (settingsBtn) {
                settingsBtn.onclick = () => this.openSettings();
            }

            // Panel navigation buttons
            const navButtons = document.querySelectorAll('.settings-nav-item');
            navButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    const section = btn.dataset.section;
                    if (section) {
                        this.switchPanel(section);
                    }
                });
            });

            // Modal close button
            const closeBtn = this.dom.get('settingsClose');
            if (closeBtn) {
                closeBtn.onclick = () => this.closeSettings();
            }

            // Cancel button
            const cancelBtn = this.dom.get('cancelSettingsBtn');
            if (cancelBtn) {
                cancelBtn.onclick = () => this.closeSettings();
            }

            // Save button
            const saveBtn = this.dom.get('saveSettingsBtn');
            if (saveBtn) {
                saveBtn.onclick = () => this.saveSettings();
            }

            // AI Provider test buttons
            const testOllamaBtn = this.dom.get('testOllamaBtn');
            if (testOllamaBtn) {
                testOllamaBtn.onclick = () => this.testProvider('ollama');
            }

            const testOpenAIBtn = this.dom.get('testOpenAIBtn');
            if (testOpenAIBtn) {
                testOpenAIBtn.onclick = () => this.testProvider('openai');
            }

            const testAnthropicBtn = this.dom.get('testAnthropicBtn');
            if (testAnthropicBtn) {
                testAnthropicBtn.onclick = () => this.testProvider('anthropic');
            }

            const testGeminiBtn = this.dom.get('testGeminiBtn');
            if (testGeminiBtn) {
                testGeminiBtn.onclick = () => this.testProvider('gemini');
            }

            // Clear storage button
            const clearBtn = this.dom.get('clearStorageBtn');
            if (clearBtn) {
                clearBtn.onclick = () => this.clearAllStorage();
            }

            // MCP: Add server button
            const addMcpServerBtn = this.dom.get('addMcpServerBtn');
            if (addMcpServerBtn) {
                addMcpServerBtn.onclick = () => this.addMcpServer();
            }

            // MCP: Auto-connect toggle
            const mcpAutoConnect = this.dom.get('mcpAutoConnect');
            if (mcpAutoConnect) {
                mcpAutoConnect.onchange = (e) => this.toggleMcpAutoConnect(e.target.checked);
            }

            // Theme change
            const themeSelect = this.dom.get('themeSelect');
            if (themeSelect) {
                themeSelect.onchange = (e) => this.previewTheme(e.target.value);
            }

            // Click outside to close
            const modal = this.dom.get('settingsModal');
            if (modal) {
                modal.onclick = (e) => {
                    if (e.target === modal) {
                        this.closeSettings();
                    }
                };
            }
        },

        /**
         * Switches to a specific settings panel
         * @param {string} panelName - The name of the panel to switch to (general, appearance, apikeys, advanced)
         */
        switchPanel(panelName) {
            console.log('[Settings] Switching to panel:', panelName);

            // Deactivate all navigation items
            const navItems = document.querySelectorAll('.settings-nav-item');
            navItems.forEach(item => {
                item.classList.remove('active');
            });

            // Deactivate all panels
            const panels = document.querySelectorAll('.settings-panel');
            panels.forEach(panel => {
                panel.classList.remove('active');
            });

            // Activate selected navigation item
            const activeNavItem = document.querySelector(`[data-section="${panelName}"]`);
            if (activeNavItem) {
                activeNavItem.classList.add('active');
            }

            // Activate selected panel
            const activePanel = document.getElementById(`panel-${panelName}`);
            if (activePanel) {
                activePanel.classList.add('active');
            }

            // Update current panel
            this.currentPanel = panelName;

            // Load MCP servers if switching to MCP panel
            if (panelName === 'mcp-servers') {
                this.loadMcpServers();
            }
        },

        /**
         * Opens the settings modal and loads current settings
         */
        openSettings() {
            const modal = this.dom.get('settingsModal');
            if (!modal) return;

            // Load current settings
            this.loadSettings();

            // Show modal
            modal.style.display = 'flex';

            // Update storage usage
            this.updateStorageUsage();

            // Ensure we're on the first panel
            this.switchPanel(this.currentPanel);
        },

        /**
         * Closes the settings modal and reverts any unsaved changes
         */
        closeSettings() {
            const modal = this.dom.get('settingsModal');
            if (modal) {
                modal.style.display = 'none';
            }

            // Revert any preview changes
            this.revertPreview();
        },

        /**
         * Loads current settings from storage and updates the UI
         */
        async loadSettings() {
            // Load Ollama URL
            const ollamaUrlInput = this.dom.get('ollamaUrl');
            if (ollamaUrlInput) {
                const aiProviders = this.app.getModule('services/ai-providers');
                if (aiProviders) {
                    ollamaUrlInput.value = aiProviders.providers.ollama.baseUrl || 'http://localhost:11434';
                }
            }

            // Load API keys (masked)
            const openaiKeyInput = this.dom.get('openaiKey');
            const anthropicKeyInput = this.dom.get('anthropicKey');
            const geminiKeyInput = this.dom.get('geminiKey');

            const aiProviders = this.app.getModule('services/ai-providers');
            if (aiProviders) {
                if (openaiKeyInput && aiProviders.providers.openai.apiKey) {
                    openaiKeyInput.value = '••••••••';
                    openaiKeyInput.dataset.hasKey = 'true';
                }
                if (anthropicKeyInput && aiProviders.providers.anthropic.apiKey) {
                    anthropicKeyInput.value = '••••••••';
                    anthropicKeyInput.dataset.hasKey = 'true';
                }
                if (geminiKeyInput && aiProviders.providers.gemini.apiKey) {
                    geminiKeyInput.value = '••••••••';
                    geminiKeyInput.dataset.hasKey = 'true';
                }
            }

            // Load max file size
            const maxFileSizeInput = this.dom.get('maxFileSize');
            if (maxFileSizeInput) {
                const maxSizeMB = (this.app.config?.storage?.maxFileSize || 10485760) / (1024 * 1024);
                maxFileSizeInput.value = Math.round(maxSizeMB);
            }

            // Load theme
            const themeSelect = this.dom.get('themeSelect');
            if (themeSelect) {
                const currentTheme = localStorage.getItem('hj_chat_theme') || 'dark';
                themeSelect.value = currentTheme;
            }
        },

        /**
         * Saves all settings to storage and applies changes
         */
        async saveSettings() {
            const notifications = this.app.getModule('ui/notifications');
            const aiProviders = this.app.getModule('services/ai-providers');

            try {
                // Save Ollama URL
                const ollamaUrlInput = this.dom.get('ollamaUrl');
                if (ollamaUrlInput && ollamaUrlInput.value && aiProviders) {
                    const newUrl = ollamaUrlInput.value.trim();
                    try {
                        new URL(newUrl);
                        aiProviders.providers.ollama.baseUrl = newUrl;
                        this.app.config.api.setBaseUrl(newUrl); // Backward compatibility
                    } catch (e) {
                        if (notifications) {
                            notifications.showError('Invalid Ollama URL format');
                        }
                        return;
                    }
                }

                // Save API keys (only if changed)
                if (aiProviders) {
                    const openaiKeyInput = this.dom.get('openaiKey');
                    if (openaiKeyInput && openaiKeyInput.value && openaiKeyInput.value !== '••••••••') {
                        await aiProviders.saveAPIKey('openai', openaiKeyInput.value.trim());
                    }

                    const anthropicKeyInput = this.dom.get('anthropicKey');
                    if (anthropicKeyInput && anthropicKeyInput.value && anthropicKeyInput.value !== '••••••••') {
                        await aiProviders.saveAPIKey('anthropic', anthropicKeyInput.value.trim());
                    }

                    const geminiKeyInput = this.dom.get('geminiKey');
                    if (geminiKeyInput && geminiKeyInput.value && geminiKeyInput.value !== '••••••••') {
                        await aiProviders.saveAPIKey('gemini', geminiKeyInput.value.trim());
                    }
                }

                // Save max file size
                const maxFileSizeInput = this.dom.get('maxFileSize');
                if (maxFileSizeInput) {
                    const maxSizeMB = parseInt(maxFileSizeInput.value);
                    if (maxSizeMB >= 1 && maxSizeMB <= 50) {
                        this.app.config.storage.maxFileSize = maxSizeMB * 1024 * 1024;
                        localStorage.setItem('hj_chat_max_file_size', this.app.config.storage.maxFileSize);
                    }
                }

                // Save theme
                const themeSelect = this.dom.get('themeSelect');
                if (themeSelect) {
                    const theme = themeSelect.value;
                    localStorage.setItem('hj_chat_theme', theme);
                    this.applyTheme(theme);
                }

                if (notifications) {
                    notifications.showSuccess('Settings saved successfully');
                }

                // Close modal
                this.closeSettings();

                // Refresh available models
                if (aiProviders) {
                    await aiProviders.detectAvailableProviders();
                }

                // Update model selector
                this.updateModelSelector();

            } catch (error) {
                console.error('[Settings] Error saving settings:', error);
                if (notifications) {
                    notifications.showError('Failed to save settings');
                }
            }
        },

        /**
         * Tests the connection to an AI provider
         * @param {string} providerId - The provider ID to test (ollama, openai, anthropic, gemini)
         */
        async testProvider(providerId) {
            const statusDiv = this.dom.get('apiStatus');
            if (!statusDiv) return;

            const notifications = this.app.getModule('ui/notifications');
            const aiProviders = this.app.getModule('services/ai-providers');

            if (!aiProviders) {
                if (notifications) {
                    notifications.showError('AI Providers module not loaded');
                }
                return;
            }

            statusDiv.textContent = `⏳ Testing ${aiProviders.providers[providerId].name}...`;
            statusDiv.className = 'status-message';

            try {
                let testSuccess = false;
                let message = '';

                switch (providerId) {
                    case 'ollama':
                        const ollamaUrlInput = this.dom.get('ollamaUrl');
                        const url = ollamaUrlInput?.value.trim() || 'http://localhost:11434';
                        const response = await fetch(`${url}/api/tags`, {
                            method: 'GET',
                            signal: AbortSignal.timeout(5000)
                        });
                        if (response.ok) {
                            const data = await response.json();
                            const modelCount = data.models?.length || 0;
                            message = `✅ Connected! ${modelCount} model(s) available`;
                            testSuccess = true;
                        } else {
                            message = `❌ Connection failed (${response.status})`;
                        }
                        break;

                    case 'openai':
                    case 'anthropic':
                    case 'gemini':
                        const inputId = `${providerId}Key`;
                        const keyInput = this.dom.get(inputId);
                        const apiKey = keyInput?.value.trim();

                        if (!apiKey || apiKey === '••••••••') {
                            if (aiProviders.providers[providerId].apiKey) {
                                message = `✅ API key configured`;
                                testSuccess = true;
                            } else {
                                message = `❌ Please enter an API key`;
                            }
                        } else {
                            // Test with the provided key
                            const testMessage = 'Hello';
                            const model = aiProviders.providers[providerId].models[0];

                            // Temporarily set the key
                            const oldKey = aiProviders.providers[providerId].apiKey;
                            aiProviders.providers[providerId].apiKey = apiKey;

                            try {
                                await aiProviders.sendMessage(providerId, model, testMessage);
                                message = `✅ API key valid! Connected successfully`;
                                testSuccess = true;
                            } catch (error) {
                                message = `❌ Invalid API key: ${error.message}`;
                                // Restore old key
                                if (oldKey) {
                                    aiProviders.providers[providerId].apiKey = oldKey;
                                } else {
                                    delete aiProviders.providers[providerId].apiKey;
                                }
                            }
                        }
                        break;
                }

                statusDiv.textContent = message;
                statusDiv.className = testSuccess ? 'status-message success' : 'status-message error';

            } catch (error) {
                statusDiv.textContent = `❌ Connection failed: ${error.message}`;
                statusDiv.className = 'status-message error';
                console.error('[Settings] Provider test error:', error);
            }
        },

        updateModelSelector() {
            // Unified selector is already in HTML, just needs to be updated when providers change
            const unifiedSelect = document.getElementById('unifiedModelSelect');
            const aiProviders = this.app.getModule('services/ai-providers');

            if (!unifiedSelect || !aiProviders) return;

            console.log('[Settings] Model selector updated - using unified dropdown');
        },

        /**
         * Updates the storage usage display
         */
        updateStorageUsage() {
            const storageUsedSpan = this.dom.get('storageUsed');
            if (!storageUsedSpan) return;

            const storage = this.app.getModule('storage');
            if (storage) {
                const bytes = storage.getSize();
                storageUsedSpan.textContent = this.formatSize(bytes);
            }
        },

        /**
         * Formats a byte size into a human-readable string
         * @param {number} bytes - The number of bytes
         * @returns {string} The formatted size string
         */
        formatSize(bytes) {
            if (bytes < 1024) return bytes + ' bytes';
            if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
            return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        },

        /**
         * Clears all storage data after user confirmation
         */
        clearAllStorage() {
            const confirmClear = confirm(
                'Are you sure you want to clear all data?\n\n' +
                'This will delete:\n' +
                '• All chat history\n' +
                '• Custom instructions (Gems)\n' +
                '• Settings\n\n' +
                'This action cannot be undone!'
            );

            if (!confirmClear) return;

            const storage = this.app.getModule('storage');
            const notifications = this.app.getModule('ui/notifications');

            if (storage) {
                storage.clear();
                
                if (notifications) {
                    notifications.showSuccess('All data cleared successfully');
                }

                // Reload to reset app state
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            }
        },

        /**
         * Previews a theme without saving
         * @param {string} theme - The theme to preview
         */
        previewTheme(theme) {
            this.originalTheme = document.body.className;
            this.applyTheme(theme);
        },

        /**
         * Reverts to the original theme if preview was not saved
         */
        revertPreview() {
            if (this.originalTheme !== undefined) {
                document.body.className = this.originalTheme;
            }
        },

        /**
         * Applies a theme to the application
         * @param {string} theme - The theme to apply
         */
        applyTheme(theme) {
            const themeModule = this.app.getModule('features/theme');
            if (themeModule && themeModule.setTheme) {
                themeModule.setTheme(theme);
            } else {
                // Fallback theme application
                document.body.className = `theme-${theme}`;
            }
        },

        /**
         * MCP: Load and render MCP servers list
         */
        async loadMcpServers() {
            const mcpEnhanced = this.app.getModule('features/mcp-enhanced');
            if (!mcpEnhanced) return;

            const serversList = this.dom.get('mcpServersList');
            const emptyState = this.dom.get('mcpEmptyState');

            if (!serversList) return;

            const servers = mcpEnhanced.servers || {};
            const serverNames = Object.keys(servers);

            if (serverNames.length === 0) {
                if (emptyState) emptyState.style.display = 'block';
                return;
            }

            if (emptyState) emptyState.style.display = 'none';

            // Clear existing server items (keep empty state)
            const existingItems = serversList.querySelectorAll('.mcp-server-item');
            existingItems.forEach(item => item.remove());

            // Render each server
            serverNames.forEach(name => {
                const server = servers[name];
                const serverItem = this.createMcpServerItem(name, server);
                serversList.appendChild(serverItem);
            });

            // Load auto-connect setting
            const autoConnect = localStorage.getItem('mcp_auto_connect') !== 'false';
            const autoConnectToggle = this.dom.get('mcpAutoConnect');
            if (autoConnectToggle) {
                autoConnectToggle.checked = autoConnect;
            }
        },

        /**
         * MCP: Create a server list item element
         */
        createMcpServerItem(name, server) {
            const item = this.dom.create('div', 'mcp-server-item');

            const info = this.dom.create('div', 'mcp-server-info');

            const nameDiv = this.dom.create('div', 'mcp-server-name');
            nameDiv.textContent = name;
            info.appendChild(nameDiv);

            const commandDiv = this.dom.create('div', 'mcp-server-command');
            commandDiv.textContent = server.command || 'N/A';
            info.appendChild(commandDiv);

            item.appendChild(info);

            const controls = this.dom.create('div', 'mcp-server-controls');

            // Toggle switch
            const toggleLabel = this.dom.create('label', 'toggle-switch');
            const toggleInput = this.dom.create('input');
            toggleInput.type = 'checkbox';
            toggleInput.checked = server.enabled !== false;
            toggleInput.onchange = () => this.toggleMcpServer(name, toggleInput.checked);

            const toggleSlider = this.dom.create('span', 'toggle-slider');

            toggleLabel.appendChild(toggleInput);
            toggleLabel.appendChild(toggleSlider);
            controls.appendChild(toggleLabel);

            // Remove button
            const removeBtn = this.dom.create('button', 'btn-icon-small');
            removeBtn.textContent = '🗑️';
            removeBtn.title = 'Remove server';
            removeBtn.onclick = () => this.removeMcpServer(name);
            controls.appendChild(removeBtn);

            item.appendChild(controls);

            return item;
        },

        /**
         * MCP: Add a new MCP server
         */
        async addMcpServer() {
            const name = prompt('Enter server name (e.g., "filesystem"):');
            if (!name || !name.trim()) return;

            const command = prompt('Enter command (e.g., "npx -y @modelcontextprotocol/server-filesystem"):');
            if (!command || !command.trim()) return;

            const argsStr = prompt('Enter arguments as JSON array (e.g., ["/path/to/dir"]) or leave empty:');
            let args = [];
            if (argsStr && argsStr.trim()) {
                try {
                    args = JSON.parse(argsStr);
                } catch (e) {
                    alert('Invalid JSON format for arguments');
                    return;
                }
            }

            const mcpEnhanced = this.app.getModule('features/mcp-enhanced');
            if (!mcpEnhanced) return;

            // Add server to configuration
            mcpEnhanced.servers[name.trim()] = {
                command: command.trim(),
                args: args,
                enabled: true
            };

            // Save to localStorage
            localStorage.setItem('mcp_servers', JSON.stringify(mcpEnhanced.servers));

            // Reload server list
            await this.loadMcpServers();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(`Server "${name}" added successfully`);
            }
        },

        /**
         * MCP: Toggle a server enabled/disabled
         */
        async toggleMcpServer(name, enabled) {
            const mcpEnhanced = this.app.getModule('features/mcp-enhanced');
            if (!mcpEnhanced || !mcpEnhanced.servers[name]) return;

            mcpEnhanced.servers[name].enabled = enabled;

            // Save to localStorage
            localStorage.setItem('mcp_servers', JSON.stringify(mcpEnhanced.servers));

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                const status = enabled ? 'enabled' : 'disabled';
                notifications.showSuccess(`Server "${name}" ${status}`);
            }
        },

        /**
         * MCP: Remove a server
         */
        async removeMcpServer(name) {
            const confirmRemove = confirm(`Remove server "${name}"?`);
            if (!confirmRemove) return;

            const mcpEnhanced = this.app.getModule('features/mcp-enhanced');
            if (!mcpEnhanced) return;

            delete mcpEnhanced.servers[name];

            // Save to localStorage
            localStorage.setItem('mcp_servers', JSON.stringify(mcpEnhanced.servers));

            // Reload server list
            await this.loadMcpServers();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(`Server "${name}" removed`);
            }
        },

        /**
         * MCP: Toggle auto-connect on startup
         */
        toggleMcpAutoConnect(enabled) {
            localStorage.setItem('mcp_auto_connect', enabled ? 'true' : 'false');

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                const status = enabled ? 'enabled' : 'disabled';
                notifications.showSuccess(`Auto-connect ${status}`);
            }
        },

        /**
         * Cleanup method to remove event listeners
         */
        cleanup() {
            console.log('[Settings] Cleaning up settings module');
            
            // Remove event listeners
            const elements = [
                'settingsBtn', 'settingsClose', 'cancelSettingsBtn',
                'saveSettingsBtn', 'testApiBtn', 'clearStorageBtn',
                'themeSelect', 'settingsModal'
            ];

            elements.forEach(id => {
                const element = this.dom.get(id);
                if (element) {
                    // Clone and replace to remove all event listeners
                    const newElement = element.cloneNode(true);
                    element.parentNode.replaceChild(newElement, element);
                }
            });

            // Clear any pending previews
            this.revertPreview();
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/settings', settings);
    }
    
    // Auto-cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (settings.cleanup) {
            settings.cleanup();
        }
    });
})();