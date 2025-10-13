// API Service Module
// Handles Ollama API communication

(function() {
    const api = {
        name: 'services/api',

        init(app) {
            console.log('[API] Initializing API service');
            this.app = app;
            this.config = app.config.api;
            this.currentController = null;
            this.connectionStatus = 'disconnected';
            this.retryCount = 0;
            this.maxRetries = 5;
            this.retryDelay = 3000;
            this.healthCheckInterval = null;
            this.preferredModels = ['tinyllama:latest', 'gemma2:2b', 'gemma:2b', 'qwen2.5:0.5b'];

            // Start connection monitoring
            this.startHealthCheck();
            this.ensureModelsAvailable();

            return this;
        },

        // Get available models
        async getModels() {
            try {
                const response = await fetch(`${this.config.baseUrl}/api/tags`, {
                    method: 'GET',
                    timeout: 5000
                });
                if (!response.ok) throw new Error('Failed to fetch models');

                const data = await response.json();
                const models = data.models || [];

                // Sort models to prioritize Gemma 3 and Qwen 2.5
                const sortedModels = models.sort((a, b) => {
                    const aName = a.name || a.model || a;
                    const bName = b.name || b.model || b;

                    // Priority order for our preferred models
                    const aPriority = this.getModelPriority(aName);
                    const bPriority = this.getModelPriority(bName);

                    return aPriority - bPriority;
                });

                return sortedModels;
            } catch (error) {
                console.error('[API] Error fetching models:', error);
                this.handleConnectionError(error);
                return [];
            }
        },

        getModelPriority(modelName) {
            const name = modelName.toLowerCase();
            if (name === 'gemma3:270m') return 0;
            if (name === 'qwen2.5:0.5b') return 1;
            if (name.includes('gemma3')) return 2;
            if (name.includes('qwen2.5')) return 3;
            if (name.includes('gemma')) return 4;
            if (name.includes('qwen')) return 5;
            return 999;
        },

        // Send chat message
        async sendMessage(message, model = 'tinyllama:latest', context = []) {
            // Parse unified model selector (format: "provider:model")
            const unifiedSelect = document.getElementById('unifiedModelSelect');
            let providerId = 'ollama';
            let modelName = model;

            if (unifiedSelect && unifiedSelect.value) {
                const parts = unifiedSelect.value.split(':');
                if (parts.length >= 2) {
                    providerId = parts[0];
                    modelName = parts.slice(1).join(':'); // Handle models with : in name
                }
            }

            // Try multi-provider system first
            const aiProviders = this.app.getModule('services/ai-providers');

            if (!aiProviders) {
                console.warn('[API] AI Providers module not loaded yet, using fallback to direct Ollama');
            }

            if (aiProviders && providerId && aiProviders.providers[providerId]?.enabled) {
                try {
                    console.log(`[API] Using ${providerId} provider for ${modelName}`);
                    const result = await aiProviders.sendMessage(providerId, modelName, message, {
                        temperature: 0.7,
                        max_tokens: 2048
                    });

                    this.connectionStatus = 'connected';
                    this.retryCount = 0;

                    return {
                        response: result.content,
                        context: context,
                        model: result.model,
                        provider: result.provider
                    };
                } catch (error) {
                    console.error(`[API] ${providerId} provider error:`, error);

                    // Show error to user
                    const notifications = this.app?.getModule?.('ui/notifications');
                    if (notifications) {
                        notifications.showError(`${aiProviders.providers[providerId].name} error: ${error.message}`);
                    }

                    return {
                        response: `Error from ${aiProviders.providers[providerId].name}: ${error.message}`,
                        context: [],
                        model: 'error'
                    };
                }
            }

            // Fallback to direct Ollama (backward compatibility)
            const availableModel = await this.getPreferredModel(model);
            console.log('[API] Sending message to Ollama:', availableModel);

            // Cancel previous request if exists
            if (this.currentController) {
                this.currentController.abort();
                await new Promise(resolve => setTimeout(resolve, 0));
            }

            this.currentController = new AbortController();

            try {
                const response = await fetch(`${this.config.baseUrl}/api/generate`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        model: availableModel,
                        prompt: message,
                        stream: false,
                        options: {
                            temperature: 0.7,
                            top_p: 0.9,
                            num_predict: 2048
                        }
                    }),
                    signal: this.currentController.signal
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('[API] Error response:', errorText);
                    throw new Error(`API error: ${response.status} - ${errorText}`);
                }

                const data = await response.json();
                this.connectionStatus = 'connected';
                this.retryCount = 0;
                return {
                    response: data.response,
                    context: data.context || [],
                    model: availableModel
                };
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log('[API] Request cancelled');
                    return null;
                }
                console.error('[API] Error sending message:', error);

                const notifications = this.app?.getModule?.('ui/notifications');
                if (notifications) {
                    notifications.showError(`Sorry, an error occurred: ${error.message}`);
                }

                this.handleConnectionError(error);

                return {
                    response: `Connection error. Attempting to reconnect to Ollama service... (Retry ${this.retryCount}/${this.maxRetries})`,
                    context: [],
                    model: 'error'
                };
            } finally {
                this.currentController = null;
            }
        },

        // Stream chat response
        async streamMessage(message, model = 'tinyllama:latest', onChunk, context = []) {
            const availableModel = await this.getPreferredModel(model);
            console.log('[API] Streaming message to', availableModel);

            if (this.currentController) {
                this.currentController.abort();
                // Wait a tick to ensure abort completes
                await new Promise(resolve => setTimeout(resolve, 0));
            }

            this.currentController = new AbortController();

            try {
                const response = await fetch(`${this.config.baseUrl}/api/generate`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        model: availableModel,
                        prompt: message,
                        stream: true,
                        context: context,
                        options: {
                            temperature: 0.7,
                            top_p: 0.9,
                            num_predict: 2048
                        }
                    }),
                    signal: this.currentController.signal
                });

                if (!response.ok) {
                    throw new Error(`API error: ${response.status}`);
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let fullResponse = '';

                while (true) {
                    const { done, value } = await reader.read();

                    if (done) break;

                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n').filter(line => line.trim());

                    for (const line of lines) {
                        try {
                            const data = JSON.parse(line);
                            if (data.response) {
                                fullResponse += data.response;
                                if (onChunk) onChunk(data.response);
                            }

                            if (data.done) {
                                this.connectionStatus = 'connected';
                                this.retryCount = 0;
                                return {
                                    response: fullResponse,
                                    context: data.context,
                                    model: availableModel
                                };
                            }
                        } catch (e) {
                            console.warn('[API] Error parsing chunk:', e);
                        }
                    }
                }
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log('[API] Stream cancelled');
                    return null;
                }
                console.error('[API] Error streaming message:', error);
                this.handleConnectionError(error);
                throw error;
            } finally {
                this.currentController = null;
            }
        },

        // Cancel current request
        cancel() {
            if (this.currentController) {
                this.currentController.abort();
                this.currentController = null;
            }
        },

        // Check API status
        async checkStatus() {
            try {
                const response = await fetch(`${this.config.baseUrl}/api/tags`, {
                    method: 'GET',
                    timeout: 5000
                });

                return response.ok;
            } catch (error) {
                console.error('[API] Status check failed:', error);
                return false;
            }
        },

        // Pull a model
        async pullModel(modelName, onProgress) {
            console.log('[API] Pulling model:', modelName);

            try {
                const response = await fetch(`${this.config.baseUrl}/api/pull`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        name: modelName,
                        stream: true
                    })
                });

                if (!response.ok) {
                    throw new Error(`Failed to pull model: ${response.status}`);
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n').filter(line => line.trim());

                    for (const line of lines) {
                        try {
                            const data = JSON.parse(line);
                            if (onProgress) onProgress(data);

                            if (data.status === 'success') {
                                console.log(`[API] Successfully pulled ${modelName}`);
                                return data;
                            }
                        } catch (e) {
                            console.warn('[API] Error parsing pull response:', e);
                        }
                    }
                }
            } catch (error) {
                console.error('[API] Error pulling model:', error);
                throw error;
            }
        },

        // Get preferred model or fallback
        async getPreferredModel(requestedModel) {
            const models = await this.getModels();
            const modelNames = models.map(m => m.name || m.model || m);

            // Check if requested model is available
            if (modelNames.includes(requestedModel)) {
                return requestedModel;
            }

            // Try preferred models in order
            for (const preferred of this.preferredModels) {
                if (modelNames.some(name => name.toLowerCase().includes(preferred.toLowerCase()))) {
                    const found = modelNames.find(name => name.toLowerCase().includes(preferred.toLowerCase()));
                    console.log(`[API] Using preferred model: ${found}`);
                    return found;
                }
            }

            // Fallback to first available model
            if (modelNames.length > 0) {
                console.log(`[API] Using fallback model: ${modelNames[0]}`);
                return modelNames[0];
            }

            return requestedModel; // Return original if no models available
        },

        // Ensure preferred models are available
        async ensureModelsAvailable() {
            console.log('[API] Checking for preferred models...');

            try {
                const models = await this.getModels();
                const modelNames = models.map(m => (m.name || m.model || m).toLowerCase());

                // Check for Gemma 3
                const hasGemma3 = modelNames.some(name => name.includes('gemma3'));
                if (!hasGemma3) {
                    console.log('[API] Gemma 3 not found, checking for pull...');
                    // Note: gemma3:270m should be pulled manually if needed
                }

                // Check for Qwen 2.5
                const hasQwen25 = modelNames.some(name => name.includes('qwen2.5'));
                if (!hasQwen25) {
                    console.log('[API] Qwen 2.5 not found, checking for pull...');
                    // Note: qwen2.5:0.5b should be pulled manually if needed
                }

                // Update model selector
                this.updateModelSelector(models);

            } catch (error) {
                console.error('[API] Error ensuring models:', error);
            }
        },

        // Pull model in background
        async pullModelInBackground(modelName) {
            const notifications = this.app?.getModule?.('ui/notifications');

            if (notifications) {
                notifications.showInfo(`Downloading ${modelName}... This may take a few minutes.`);
            }

            try {
                await this.pullModel(modelName, (progress) => {
                    if (progress.status) {
                        console.log(`[API] ${modelName}: ${progress.status}`);
                    }
                });

                if (notifications) {
                    notifications.showSuccess(`Successfully downloaded ${modelName}`);
                }

                // Refresh models list
                this.ensureModelsAvailable();

            } catch (error) {
                console.error(`[API] Failed to pull ${modelName}:`, error);
                if (notifications) {
                    notifications.showError(`Failed to download ${modelName}`);
                }
            }
        },

        // Update model selector UI
        updateModelSelector(models) {
            const modelSelect = document.getElementById('modelSelect');
            if (!modelSelect) return;

            // Clear existing options
            modelSelect.innerHTML = '';

            // Add models with preferred ones first
            models.forEach(model => {
                const modelName = model.name || model.model || model;
                const option = document.createElement('option');
                option.value = modelName;
                option.textContent = modelName;

                // Mark preferred models
                if (this.preferredModels.some(p => modelName.toLowerCase().includes(p.toLowerCase()))) {
                    option.textContent = `⭐ ${modelName}`;
                }

                modelSelect.appendChild(option);
            });

            // Select first preferred model if available
            const preferredOption = Array.from(modelSelect.options).find(opt => opt.textContent.startsWith('⭐'));
            if (preferredOption) {
                modelSelect.value = preferredOption.value;
            }
        },

        // Handle connection errors with retry logic
        handleConnectionError(error) {
            this.connectionStatus = 'error';
            console.error('[API] Connection error:', error);

            if (this.retryCount < this.maxRetries) {
                this.retryCount++;
                console.log(`[API] Retrying connection... (${this.retryCount}/${this.maxRetries})`);

                setTimeout(() => {
                    this.checkStatus().then(isConnected => {
                        if (isConnected) {
                            console.log('[API] Reconnected successfully!');
                            this.connectionStatus = 'connected';
                            this.retryCount = 0;
                            this.ensureModelsAvailable();

                            const notifications = this.app?.getModule?.('ui/notifications');
                            if (notifications) {
                                notifications.showSuccess('Reconnected to Ollama service');
                            }
                        } else {
                            this.handleConnectionError(new Error('Reconnection failed'));
                        }
                    });
                }, this.retryDelay * this.retryCount);
            } else {
                console.error('[API] Max retries reached. Please check Ollama service.');
                const notifications = this.app?.getModule?.('ui/notifications');
                if (notifications) {
                    notifications.showError('Unable to connect to Ollama. Please ensure the service is running.');
                }
            }
        },

        // Start health check monitoring
        startHealthCheck() {
            // Initial check
            this.checkStatus().then(isConnected => {
                this.connectionStatus = isConnected ? 'connected' : 'disconnected';
                if (isConnected) {
                    this.ensureModelsAvailable();
                }
            });

            // Regular health checks every 30 seconds
            this.healthCheckInterval = setInterval(() => {
                this.checkStatus().then(isConnected => {
                    const wasConnected = this.connectionStatus === 'connected';
                    this.connectionStatus = isConnected ? 'connected' : 'disconnected';

                    // Handle reconnection
                    if (!wasConnected && isConnected) {
                        console.log('[API] Connection restored!');
                        this.retryCount = 0;
                        this.ensureModelsAvailable();

                        const notifications = this.app?.getModule?.('ui/notifications');
                        if (notifications) {
                            notifications.showSuccess('Connection to Ollama restored');
                        }
                    }

                    // Handle disconnection
                    if (wasConnected && !isConnected) {
                        console.log('[API] Connection lost!');
                        this.handleConnectionError(new Error('Connection lost'));
                    }
                });
            }, 30000);
        },

        // Stop health check monitoring
        stopHealthCheck() {
            if (this.healthCheckInterval) {
                clearInterval(this.healthCheckInterval);
                this.healthCheckInterval = null;
            }
        },

        // Cleanup method for proper resource disposal
        cleanup() {
            console.log('[API] Cleaning up API service');
            this.stopHealthCheck();
            this.cancel();
            this.currentController = null;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('services/api', api);
    }
})();