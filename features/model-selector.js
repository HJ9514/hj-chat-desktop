/**
 * Enhanced Model Selector Module
 * Provides a rich model selection UI with detailed descriptions, specifications, and pricing.
 * Replaces the basic dropdown with a custom interface showing model metadata.
 * @module features/model-selector
 */

(function() {
    const modelSelector = {
        name: 'features/model-selector',
        isOpen: false,
        currentModel: 'ollama:mistral',

        /**
         * Model definitions with metadata including icons, badges, descriptions, and specs
         * @type {Object.<string, {name: string, provider: string, badge: string, description: string, specs: string[], free: boolean, icon: string}>}
         */
        models: {
            // Free - Ollama
            'ollama:tinyllama:latest': {
                name: 'TinyLlama',
                provider: 'Ollama',
                badge: 'FREE',
                description: 'Tiny but fast model for simple tasks',
                specs: ['1.1B params', '✓ Local', '⚡⚡⚡ Fastest'],
                free: true,
                icon: '🚀'
            },
            'ollama:gemma2:2b': {
                name: 'Gemma 2B',
                provider: 'Ollama',
                badge: 'FREE',
                description: 'Balanced speed and quality',
                specs: ['2B params', '✓ Local', '⚡⚡ Fast'],
                free: true,
                icon: '⚖️'
            },
            'ollama:llama2': {
                name: 'Llama 2',
                provider: 'Ollama',
                badge: 'FREE',
                description: 'Quality general-purpose model',
                specs: ['7B params', '✓ Local', '🎯 Accurate'],
                free: true,
                icon: '🦙'
            },
            'ollama:mistral': {
                name: 'Mistral 7B',
                provider: 'Ollama',
                badge: 'FREE',
                description: 'Fast, balanced, great for code',
                specs: ['7B params', '✓ Local', '⚡ Fast'],
                free: true,
                icon: '🌬️'
            },

            // Free - Gemini
            'gemini:gemini-1.5-flash': {
                name: 'Gemini 1.5 Flash',
                provider: 'Google',
                badge: 'FREE',
                description: "Google's fast model, 15 req/min free",
                specs: ['Multimodal', '🌐 Cloud', '⚡ Fast'],
                free: true,
                icon: '💎'
            },
            'gemini:gemini-pro': {
                name: 'Gemini Pro',
                provider: 'Google',
                badge: 'FREE',
                description: 'Balanced performance, free tier',
                specs: ['Multimodal', '🌐 Cloud', '🎯 Balanced'],
                free: true,
                icon: '💎'
            },

            // Paid - Gemini
            'gemini:gemini-1.5-pro': {
                name: 'Gemini 1.5 Pro',
                provider: 'Google',
                badge: '$7/M',
                description: "Google's most capable model",
                specs: ['2M context', '🌐 Cloud', '🧠 Smart'],
                free: false,
                icon: '💎'
            },

            // Paid - OpenAI
            'openai:gpt-4o': {
                name: 'GPT-4o',
                provider: 'OpenAI',
                badge: '$5/M',
                description: 'Latest OpenAI model, best reasoning',
                specs: ['128K context', '🌐 Cloud', '🎯 Accurate'],
                free: false,
                icon: '🤖'
            },
            'openai:gpt-4o-mini': {
                name: 'GPT-4o Mini',
                provider: 'OpenAI',
                badge: '$0.30/M',
                description: 'Fast and affordable GPT-4 variant',
                specs: ['128K context', '🌐 Cloud', '⚡ Fast'],
                free: false,
                icon: '🤖'
            },
            'openai:gpt-4-turbo': {
                name: 'GPT-4 Turbo',
                provider: 'OpenAI',
                badge: '$10/M',
                description: 'Powerful reasoning, vision capable',
                specs: ['128K context', '🌐 Cloud', '🧠 Smart'],
                free: false,
                icon: '🤖'
            },
            'openai:gpt-3.5-turbo': {
                name: 'GPT-3.5 Turbo',
                provider: 'OpenAI',
                badge: '$0.50/M',
                description: 'Fast and cost-effective',
                specs: ['16K context', '🌐 Cloud', '⚡ Fast'],
                free: false,
                icon: '🤖'
            },

            // Paid - Anthropic
            'anthropic:claude-3-5-sonnet-20241022': {
                name: 'Claude 3.5 Sonnet',
                provider: 'Anthropic',
                badge: '$3/M',
                description: 'Latest Claude, best for coding',
                specs: ['200K context', '🌐 Cloud', '💻 Coder'],
                free: false,
                icon: '🎭'
            },
            'anthropic:claude-3-opus-20240229': {
                name: 'Claude 3 Opus',
                provider: 'Anthropic',
                badge: '$15/M',
                description: 'Most powerful Claude, top reasoning',
                specs: ['200K context', '🌐 Cloud', '🧠 Smart'],
                free: false,
                icon: '🎭'
            },
            'anthropic:claude-3-haiku-20240307': {
                name: 'Claude 3 Haiku',
                provider: 'Anthropic',
                badge: '$0.25/M',
                description: 'Fast and efficient',
                specs: ['200K context', '🌐 Cloud', '⚡ Fast'],
                free: false,
                icon: '🎭'
            }
        },

        /**
         * Initializes the model selector module
         * @param {Object} app - The main application instance
         * @returns {Object} The module instance
         */
        init(app) {
            console.log('[Model Selector] Initializing enhanced model selector');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');

            if (!this.dom || !this.events) {
                console.error('[Model Selector] Required modules not available');
                return this;
            }

            this.enhanceModelSelector();
            this.setupEventHandlers();

            return this;
        },

        enhanceModelSelector() {
            const originalSelect = this.dom.get('unifiedModelSelect');
            if (!originalSelect) {
                console.warn('[Model Selector] Original selector not found');
                return;
            }

            // Get current selection
            this.currentModel = originalSelect.value || 'ollama:mistral';

            // Hide original select
            originalSelect.style.display = 'none';

            // Create enhanced selector
            const container = this.createEnhancedSelector();
            originalSelect.parentNode.insertBefore(container, originalSelect);

            // Keep original select synced
            this.originalSelect = originalSelect;
        },

        createEnhancedSelector() {
            const container = this.dom.create('div', 'model-selector-enhanced');
            container.id = 'modelSelectorEnhanced';

            // Current model button
            const currentButton = this.createCurrentButton();
            container.appendChild(currentButton);

            // Dropdown
            const dropdown = this.createDropdown();
            container.appendChild(dropdown);

            return container;
        },

        createCurrentButton() {
            const button = this.dom.create('button', 'current-model');
            button.id = 'modelSelectorBtn';
            button.type = 'button';

            this.updateCurrentButton(button);

            button.onclick = () => this.toggleDropdown();

            return button;
        },

        updateCurrentButton(button) {
            const model = this.models[this.currentModel];
            if (!model) return;

            button.innerHTML = '';

            const icon = this.dom.create('span', 'model-icon');
            icon.textContent = model.icon;
            button.appendChild(icon);

            const name = this.dom.create('span', 'model-name');
            name.textContent = model.name;
            button.appendChild(name);

            const tag = this.dom.create('span', model.free ? 'model-tag free' : 'model-tag premium');
            tag.textContent = model.badge;
            button.appendChild(tag);

            const arrow = this.dom.create('span', 'dropdown-arrow');
            arrow.textContent = this.isOpen ? '▲' : '▼';
            button.appendChild(arrow);
        },

        createDropdown() {
            const dropdown = this.dom.create('div', 'model-dropdown');
            dropdown.id = 'modelDropdown';
            dropdown.style.display = 'none';

            // Free models section
            const freeSection = this.createModelSection('🆓 Free Options', true);
            dropdown.appendChild(freeSection);

            // Paid models section
            const paidSection = this.createModelSection('💰 Premium Options', false);
            dropdown.appendChild(paidSection);

            // Footer
            const footer = this.createDropdownFooter();
            dropdown.appendChild(footer);

            return dropdown;
        },

        createModelSection(title, freeOnly) {
            const section = this.dom.create('div', 'model-section');

            const heading = this.dom.create('h4');
            heading.textContent = title;
            section.appendChild(heading);

            // Filter models
            const filteredModels = Object.entries(this.models).filter(([_, model]) =>
                model.free === freeOnly
            );

            filteredModels.forEach(([modelId, model]) => {
                const option = this.createModelOption(modelId, model);
                section.appendChild(option);
            });

            return section;
        },

        createModelOption(modelId, model) {
            const option = this.dom.create('div', 'model-option');
            option.dataset.model = modelId;

            if (modelId === this.currentModel) {
                option.classList.add('selected');
            }

            // Header
            const header = this.dom.create('div', 'model-header');

            const nameSpan = this.dom.create('span', 'model-name');
            nameSpan.textContent = `${model.icon} ${model.name}`;
            header.appendChild(nameSpan);

            const badge = this.dom.create('span', model.free ? 'model-badge free' : 'model-badge premium');
            badge.textContent = model.badge;
            header.appendChild(badge);

            option.appendChild(header);

            // Description
            const desc = this.dom.create('div', 'model-description');
            desc.textContent = model.description;
            option.appendChild(desc);

            // Specs
            const specs = this.dom.create('div', 'model-specs');
            model.specs.forEach(spec => {
                const specSpan = this.dom.create('span', 'spec');
                specSpan.textContent = spec;
                specs.appendChild(specSpan);
            });
            option.appendChild(specs);

            // Click handler
            option.onclick = () => this.selectModel(modelId);

            return option;
        },

        createDropdownFooter() {
            const footer = this.dom.create('div', 'model-footer');

            const button = this.dom.create('button', 'install-ollama-btn');
            button.textContent = '📦 Install Ollama (FREE)';
            button.type = 'button';
            button.onclick = () => {
                this.closeDropdown();
                // Trigger the existing free models helper
                const freeModelsBtn = this.dom.get('installOllamaBtn');
                if (freeModelsBtn) freeModelsBtn.click();
            };

            footer.appendChild(button);
            return footer;
        },

        setupEventHandlers() {
            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                const container = document.getElementById('modelSelectorEnhanced');
                if (container && !container.contains(e.target) && this.isOpen) {
                    this.closeDropdown();
                }
            });
        },

        toggleDropdown() {
            if (this.isOpen) {
                this.closeDropdown();
            } else {
                this.openDropdown();
            }
        },

        openDropdown() {
            const dropdown = document.getElementById('modelDropdown');
            if (dropdown) {
                dropdown.style.display = 'block';
                this.isOpen = true;
                this.updateCurrentButton(document.getElementById('modelSelectorBtn'));
            }
        },

        closeDropdown() {
            const dropdown = document.getElementById('modelDropdown');
            if (dropdown) {
                dropdown.style.display = 'none';
                this.isOpen = false;
                this.updateCurrentButton(document.getElementById('modelSelectorBtn'));
            }
        },

        /**
         * Selects a model and updates the UI
         * @param {string} modelId - The ID of the model to select
         */
        selectModel(modelId) {
            console.log('[Model Selector] Selected model:', modelId);

            this.currentModel = modelId;

            // Update original select
            if (this.originalSelect) {
                this.originalSelect.value = modelId;

                // Trigger change event
                const event = new Event('change', { bubbles: true });
                this.originalSelect.dispatchEvent(event);
            }

            // Update UI
            this.updateCurrentButton(document.getElementById('modelSelectorBtn'));

            // Update selected state in dropdown
            const options = document.querySelectorAll('.model-option');
            options.forEach(opt => {
                if (opt.dataset.model === modelId) {
                    opt.classList.add('selected');
                } else {
                    opt.classList.remove('selected');
                }
            });

            // Close dropdown
            this.closeDropdown();

            // Notify
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                const model = this.models[modelId];
                notifications.showSuccess(`Switched to ${model.name}`);
            }

            // Publish event
            this.events.publish('modelChanged', { modelId, model: this.models[modelId] });
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/model-selector', modelSelector);
    }
})();
