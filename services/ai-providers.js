// AI Providers Module
// Multi-provider AI support: OpenAI, Claude, Gemini, Ollama

(function() {
    const ErrorHandler = require('../utils/error-handler');
    const logger = require('../utils/logger');
    const CONSTANTS = require('../config/constants');

    const aiProviders = {
        name: 'services/ai-providers',

        providers: {
            ollama: {
                name: 'Ollama (Local)',
                enabled: true,  // Always enabled by default
                requiresKey: false,
                baseUrl: 'http://localhost:11434',
                models: ['tinyllama:latest', 'gemma2:2b', 'llama2', 'mistral']
            },
            openai: {
                name: 'OpenAI',
                enabled: false,
                requiresKey: true,
                baseUrl: 'https://api.openai.com/v1',
                models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
                keyName: 'OPENAI_API_KEY'
            },
            anthropic: {
                name: 'Claude (Anthropic)',
                enabled: false,
                requiresKey: true,
                baseUrl: 'https://api.anthropic.com/v1',
                models: ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
                keyName: 'ANTHROPIC_API_KEY',
                version: '2023-06-01'
            },
            gemini: {
                name: 'Google Gemini',
                enabled: false,
                requiresKey: true,
                baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
                models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
                keyName: 'GEMINI_API_KEY'
            }
        },

        async init(app) {
            logger.info('ai-providers', 'Initializing multi-provider support');
            this.app = app;
            this.rateLimiter = app.getModule('utils/rate-limiter');
            this.deduplicator = app.getModule('utils/request-deduplicator');
            await this.loadAPIKeys();
            await this.detectAvailableProviders();
            logger.info('ai-providers', 'Initialization complete');
            return this;
        },

        // Load API keys from secure storage
        async loadAPIKeys() {
            const secureStorage = this.app.getModule('utils/secure-storage');
            if (!secureStorage) {
                logger.error('ai-providers', 'Secure storage not available - cannot load API keys');
                return;
            }

            // Verify encryption is working
            if (!secureStorage.masterKey) {
                logger.error('ai-providers', 'Secure storage encryption not initialized - cannot load API keys');
                return;
            }

            for (const [providerId, provider] of Object.entries(this.providers)) {
                if (provider.requiresKey) {
                    const storageKey = `ai_key_${providerId}`;
                    try {
                        const apiKey = await secureStorage.getSecure(storageKey);
                        if (apiKey) {
                            provider.apiKey = apiKey;
                            provider.enabled = true;
                            logger.info('ai-providers', `Loaded API key for ${provider.name}`);
                        }
                    } catch (err) {
                        ErrorHandler.handle('ai-providers:loadAPIKeys', err, {
                            metadata: { providerId },
                            userMessage: `Failed to load API key for ${provider.name}`
                        });
                    }
                }
            }
        },

        // Save API key securely
        async saveAPIKey(providerId, apiKey) {
            return await ErrorHandler.wrap('ai-providers:saveAPIKey', async () => {
                const provider = this.providers[providerId];
                if (!provider) {
                    throw new Error(`Unknown provider: ${providerId}`);
                }

                // Validate API key format
                if (!apiKey || typeof apiKey !== 'string') {
                    throw new Error('API key must be a non-empty string');
                }

                // Validate minimum length
                if (apiKey.trim().length < CONSTANTS.SECURITY.MIN_API_KEY_LENGTH) {
                    throw new Error(`API key must be at least ${CONSTANTS.SECURITY.MIN_API_KEY_LENGTH} characters`);
                }

                // Ensure secure storage is available
                const secureStorage = this.app.getModule('utils/secure-storage');
                if (!secureStorage) {
                    throw new Error('Secure storage is required for API keys. Cannot save keys without encryption.');
                }

                // Verify encryption is initialized
                if (!secureStorage.masterKey) {
                    throw new Error('Secure storage encryption not initialized. Cannot save unencrypted API keys.');
                }

                // Verify database is available
                if (!secureStorage.db) {
                    throw new Error('Secure storage database not available. Cannot save API keys.');
                }

                // Save using encrypted storage
                await secureStorage.setSecure(`ai_key_${providerId}`, apiKey);

                provider.apiKey = apiKey;
                provider.enabled = true;

                logger.info('ai-providers', `Saved encrypted API key for ${provider.name}`);
            }, {
                critical: true,
                notify: true,
                userMessage: `Failed to save API key for ${this.providers[providerId]?.name || providerId}`,
                rethrow: true
            });
        },

        // Remove API key
        async removeAPIKey(providerId) {
            return await ErrorHandler.wrap('ai-providers:removeAPIKey', async () => {
                const provider = this.providers[providerId];
                if (!provider) return;

                const secureStorage = this.app.getModule('utils/secure-storage');
                if (!secureStorage) {
                    logger.error('ai-providers', 'Secure storage not available. Cannot remove API key.');
                    return;
                }

                await secureStorage.removeSecure(`ai_key_${providerId}`);
                delete provider.apiKey;
                provider.enabled = provider.requiresKey ? false : true;

                logger.info('ai-providers', `Removed API key for ${provider.name}`);
            }, {
                notify: true,
                userMessage: `Failed to remove API key for ${this.providers[providerId]?.name || providerId}`
            });
        },

        // Detect available providers
        async detectAvailableProviders() {
            // Check Ollama
            try {
                const response = await fetch(`${this.providers.ollama.baseUrl}/api/tags`, {
                    method: 'GET',
                    signal: AbortSignal.timeout(3000)
                });
                this.providers.ollama.enabled = response.ok;
                if (response.ok) {
                    const data = await response.json();
                    const models = data.models?.map(m => m.name || m.model || m) || [];
                    if (models.length > 0) {
                        this.providers.ollama.models = models;
                    }
                }
            } catch (error) {
                this.providers.ollama.enabled = false;
                console.warn('[AI Providers] Ollama not available');
            }

            // Other providers are enabled if they have API keys
            console.log('[AI Providers] Detection complete');
        },

        // Get enabled providers
        getEnabledProviders() {
            return Object.entries(this.providers)
                .filter(([id, provider]) => provider.enabled)
                .map(([id, provider]) => ({ id, ...provider }));
        },

        // Send message to specific provider
        async sendMessage(providerId, model, message, options = {}) {
            const provider = this.providers[providerId];
            if (!provider) throw new Error(`Unknown provider: ${providerId}`);
            if (!provider.enabled) throw new Error(`Provider not enabled: ${provider.name}`);

            // Use deduplicator to prevent duplicate requests
            if (this.deduplicator) {
                return await this.deduplicator.deduplicate(
                    providerId,
                    model,
                    message,
                    options,
                    async () => {
                        // Check rate limit before making request
                        if (this.rateLimiter) {
                            try {
                                await this.rateLimiter.checkLimit(providerId);
                            } catch (error) {
                                // Rate limit exceeded - show helpful error with stats
                                const stats = this.rateLimiter.getProviderStats(providerId);
                                throw new Error(
                                    `${error.message}\n` +
                                    `Current usage: ${stats.current}/${stats.limit} requests per minute`
                                );
                            }
                        }

                        // Execute actual request
                        switch (providerId) {
                            case 'ollama':
                                return await this.sendOllama(model, message, options);
                            case 'openai':
                                return await this.sendOpenAI(model, message, options);
                            case 'anthropic':
                                return await this.sendAnthropic(model, message, options);
                            case 'gemini':
                                return await this.sendGemini(model, message, options);
                            default:
                                throw new Error(`Provider not implemented: ${providerId}`);
                        }
                    }
                );
            }

            // Fallback if deduplicator not available
            if (this.rateLimiter) {
                try {
                    await this.rateLimiter.checkLimit(providerId);
                } catch (error) {
                    const stats = this.rateLimiter.getProviderStats(providerId);
                    throw new Error(
                        `${error.message}\n` +
                        `Current usage: ${stats.current}/${stats.limit} requests per minute`
                    );
                }
            }

            switch (providerId) {
                case 'ollama':
                    return await this.sendOllama(model, message, options);
                case 'openai':
                    return await this.sendOpenAI(model, message, options);
                case 'anthropic':
                    return await this.sendAnthropic(model, message, options);
                case 'gemini':
                    return await this.sendGemini(model, message, options);
                default:
                    throw new Error(`Provider not implemented: ${providerId}`);
            }
        },

        // Ollama implementation
        async sendOllama(model, message, options) {
            const provider = this.providers.ollama;

            console.log(`[AI Providers] Sending to Ollama - Model: ${model}, URL: ${provider.baseUrl}/api/generate`);

            try {
                // Add timeout to prevent hanging
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

                const response = await fetch(`${provider.baseUrl}/api/generate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        model: model,
                        prompt: message,
                        stream: false,
                        options: {
                            temperature: options.temperature || 0.7,
                            top_p: options.top_p || 0.9,
                            num_predict: options.max_tokens || 2048
                        }
                    }),
                    signal: controller.signal
                });

                clearTimeout(timeoutId);

                // Check if response exists
                if (!response) {
                    throw new Error('No response received from Ollama - connection may have been aborted or failed');
                }

                console.log(`[AI Providers] Response status: ${response.status}, OK: ${response.ok}`);

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error(`[AI Providers] Error response: ${errorText}`);

                    // Provide specific error messages based on status
                    if (response.status === 404) {
                        throw new Error(`Model "${model}" not found. Available models: tinyllama:latest, gemma2:2b. Try "ollama pull ${model}"`);
                    } else {
                        throw new Error(`Ollama HTTP ${response.status}: ${errorText}`);
                    }
                }

                const data = await response.json();
                console.log(`[AI Providers] Success! Got ${data.response?.length || 0} chars`);
                return {
                    content: data.response,
                    model: model,
                    provider: 'ollama'
                };
            } catch (error) {
                console.error(`[AI Providers] ERROR - Type: ${error.name}, Message: ${error.message}`);
                console.error(`[AI Providers] Full error:`, error);

                // Handle timeout
                if (error.name === 'AbortError') {
                    const isDev = process.env.NODE_ENV === 'development';
                    throw new Error(isDev
                        ? `Request timed out after 30 seconds. The model might be loading.`
                        : `Request timed out. Please try again.`
                    );
                }

                // Network/connection errors (including CORS)
                if (error.name === 'TypeError') {
                    const isDev = process.env.NODE_ENV === 'development';
                    throw new Error(isDev
                        ? `Cannot connect to Ollama at ${provider.baseUrl}. Make sure "ollama serve" is running.`
                        : `Cannot connect to AI service. Please check if the service is running.`
                    );
                }

                // Re-throw other errors with original message
                throw error;
            }
        },

        // OpenAI implementation
        async sendOpenAI(model, message, options) {
            const provider = this.providers.openai;
            if (!provider.apiKey) {
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? 'OpenAI API key not configured'
                    : 'AI service not configured. Please add your API key.'
                );
            }

            const response = await fetch(`${provider.baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${provider.apiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    messages: [{ role: 'user', content: message }],
                    temperature: options.temperature || 0.7,
                    max_tokens: options.max_tokens || 2048
                })
            });

            if (!response.ok) {
                const error = await response.json();
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? `OpenAI error: ${error.error?.message || response.status}`
                    : `AI service error. Please try again.`
                );
            }

            const data = await response.json();
            return {
                content: data.choices[0].message.content,
                model: model,
                provider: 'openai'
            };
        },

        // Claude/Anthropic implementation
        async sendAnthropic(model, message, options) {
            const provider = this.providers.anthropic;
            if (!provider.apiKey) {
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? 'Anthropic API key not configured'
                    : 'AI service not configured. Please add your API key.'
                );
            }

            const response = await fetch(`${provider.baseUrl}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': provider.apiKey,
                    'anthropic-version': provider.version
                },
                body: JSON.stringify({
                    model: model,
                    messages: [{ role: 'user', content: message }],
                    max_tokens: options.max_tokens || 2048,
                    temperature: options.temperature || 0.7
                })
            });

            if (!response.ok) {
                const error = await response.json();
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? `Anthropic error: ${error.error?.message || response.status}`
                    : `AI service error. Please try again.`
                );
            }

            const data = await response.json();
            return {
                content: data.content[0].text,
                model: model,
                provider: 'anthropic'
            };
        },

        // Google Gemini implementation
        async sendGemini(model, message, options) {
            const provider = this.providers.gemini;
            if (!provider.apiKey) {
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? 'Gemini API key not configured'
                    : 'AI service not configured. Please add your API key.'
                );
            }

            const response = await fetch(
                `${provider.baseUrl}/models/${model}:generateContent`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': provider.apiKey
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [{ text: message }]
                        }],
                        generationConfig: {
                            temperature: options.temperature || 0.7,
                            maxOutputTokens: options.max_tokens || 2048
                        }
                    })
                }
            );

            if (!response.ok) {
                const error = await response.json();
                const isDev = process.env.NODE_ENV === 'development';
                throw new Error(isDev
                    ? `Gemini error: ${error.error?.message || response.status}`
                    : `AI service error. Please try again.`
                );
            }

            const data = await response.json();
            return {
                content: data.candidates[0].content.parts[0].text,
                model: model,
                provider: 'gemini'
            };
        },

        // Stream message (for real-time responses)
        async streamMessage(providerId, model, message, onChunk, options = {}) {
            // Check rate limit for streaming requests too
            if (this.rateLimiter) {
                try {
                    await this.rateLimiter.checkLimit(providerId);
                } catch (error) {
                    const stats = this.rateLimiter.getProviderStats(providerId);
                    throw new Error(
                        `${error.message}\n` +
                        `Current usage: ${stats.current}/${stats.limit} requests per minute`
                    );
                }
            }

            // Currently only Ollama supports streaming in this implementation
            if (providerId !== 'ollama') {
                // For non-streaming providers, send regular message and return full response
                const result = await this.sendMessage(providerId, model, message, options);
                if (onChunk) onChunk(result.content);
                return result;
            }

            // Ollama streaming
            const provider = this.providers.ollama;
            const response = await fetch(`${provider.baseUrl}/api/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: model,
                    prompt: message,
                    stream: true,
                    options: {
                        temperature: options.temperature || 0.7,
                        top_p: options.top_p || 0.9,
                        num_predict: options.max_tokens || 2048
                    }
                })
            });

            if (!response.ok) throw new Error(`Ollama error: ${response.status}`);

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
                            return {
                                content: fullResponse,
                                model: model,
                                provider: 'ollama'
                            };
                        }
                    } catch (e) {
                        console.warn('[AI Providers] Error parsing chunk:', e);
                    }
                }
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('services/ai-providers', aiProviders);
    }
})();
