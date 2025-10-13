// Custom Instructions Feature Module
// Handles Custom Instructions functionality - preset prompts and templates

(function() {
    const gems = {
        name: 'features/gems',

        defaultInstructions: [
            {
                id: 'coding',
                name: '◻ Coding',
                icon: '◻',
                prompt: 'You are a helpful coding assistant. Help me write clean, efficient code and explain your solutions.',
                custom: false
            },
            {
                id: 'writer',
                name: '○ Writer',
                icon: '○',
                prompt: 'You are a creative writing assistant. Help me improve my writing, suggest ideas, and refine my text.',
                custom: false
            },
            {
                id: 'tutor',
                name: '◯ Tutor',
                icon: '◯',
                prompt: 'You are a patient and knowledgeable tutor. Explain concepts clearly and help me learn effectively.',
                custom: false
            },
            {
                id: 'translator',
                name: '⬡ Translator',
                icon: '⬡',
                prompt: 'You are a professional translator. Help me translate text accurately between languages.',
                custom: false
            },
            {
                id: 'analyst',
                name: '▭ Analyst',
                icon: '▭',
                prompt: 'You are a data analyst. Help me analyze information, identify patterns, and draw insights.',
                custom: false
            }
        ],

        init(app) {
            console.log('[CustomInstructions] Initializing custom instructions module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.storage = app.getModule('storage');
            this.events = app.getModule('events');
            this.loadInstructions();
            this.setupEventHandlers();
            this.renderInstructions();

            // Show active instruction indicator if one is already selected
            setTimeout(() => {
                if (this.app.state.currentInstruction) {
                    this.updateHeaderIndicator();
                }
            }, 100);

            return this;
        },

        loadInstructions() {
            // Load custom instructions from storage
            const savedInstructions = this.storage.get('custom_instructions') || [];

            // Load overrides for default instructions
            const overrides = this.storage.get('gem_overrides') || {};

            // Apply overrides to default instructions
            const updatedDefaultInstructions = this.defaultInstructions.map(instruction => {
                if (overrides[instruction.id]) {
                    return { ...instruction, ...overrides[instruction.id] };
                }
                return instruction;
            });

            this.instructions = [...updatedDefaultInstructions, ...savedInstructions];
        },

        saveInstructionOverrides() {
            // Save overrides for default instructions
            const overrides = {};
            this.instructions.forEach(instruction => {
                if (!instruction.custom) {
                    const defaultInstruction = this.defaultInstructions.find(d => d.id === instruction.id);
                    if (defaultInstruction && (instruction.name !== defaultInstruction.name || instruction.prompt !== defaultInstruction.prompt || instruction.icon !== defaultInstruction.icon)) {
                        overrides[instruction.id] = {
                            name: instruction.name,
                            icon: instruction.icon,
                            prompt: instruction.prompt
                        };
                    }
                }
            });
            this.storage.set('gem_overrides', overrides);
        },

        saveInstructions() {
            // Save only custom instructions
            const customInstructions = this.instructions.filter(instruction => instruction.custom);
            this.storage.set('custom_instructions', customInstructions);
        },

        setupEventHandlers() {
            // Add instruction button
            const addBtn = this.dom.get('gemsAddBtn');
            if (addBtn) {
                addBtn.onclick = () => this.showInstructionModal();
            }
        },

        renderInstructions() {
            const instructionsList = this.dom.get('gemsList');
            if (!instructionsList) return;

            this.dom.clear(instructionsList);

            this.instructions.forEach(instruction => {
                const instructionElement = this.createInstructionElement(instruction);
                instructionsList.appendChild(instructionElement);
            });
        },

        createInstructionElement(instruction) {
            const instructionDiv = this.dom.create('div', instruction.custom ? 'gem-item custom' : 'gem-item');
            instructionDiv.dataset.gemId = instruction.id;

            // Mark as active if it's the current instruction
            if (this.app.state.currentInstruction?.id === instruction.id) {
                instructionDiv.classList.add('active');
            }

            // Create instruction content span
            const instructionContent = this.dom.create('span', 'gem-content');
            instructionContent.textContent = instruction.icon + ' ' + instruction.name;
            instructionDiv.appendChild(instructionContent);
            instructionDiv.title = instruction.prompt;

            // Click to use instruction
            instructionContent.onclick = () => this.useInstruction(instruction, instructionDiv);

            // Add action buttons container
            const actions = this.dom.create('div', 'gem-actions');

            // Add edit button for all instructions
            const editBtn = this.dom.create('button', 'gem-edit');
            editBtn.textContent = '⚬';
            editBtn.title = 'Edit instruction';
            editBtn.onclick = (e) => {
                e.stopPropagation();
                this.editInstruction(instruction);
            };
            actions.appendChild(editBtn);

            // Add remove button for custom instructions
            if (instruction.custom) {
                const removeBtn = this.dom.create('button', 'gem-remove');
                removeBtn.textContent = '×';
                removeBtn.onclick = (e) => {
                    e.stopPropagation();
                    this.removeInstruction(instruction.id);
                };
                actions.appendChild(removeBtn);
            }

            instructionDiv.appendChild(actions);
            return instructionDiv;
        },

        editInstruction(instruction) {
            console.log('[Custom Instructions] Editing instruction:', instruction.name);
            this.showInstructionModal(instruction);
        },

        useInstruction(instruction, element) {
            console.log('[Custom Instructions] Using instruction:', instruction.name);

            // Toggle off if clicking the same active instruction
            if (this.app.state.currentInstruction?.id === instruction.id) {
                this.app.state.currentInstruction = null;
                this.updateActiveInstructionUI(null);

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo(`Deactivated ${instruction.name} instruction`);
                }
                return;
            }

            // Set the context for the conversation
            this.app.state.currentInstruction = instruction;

            // Update UI to show active instruction
            this.updateActiveInstructionUI(instruction.id);

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showSuccess(`Activated ${instruction.name} instruction`);
            }

            // Optionally set initial prompt
            const input = this.app.getModule('ui/input');
            if (input && instruction.initialPrompt) {
                input.setInputValue(instruction.initialPrompt);
            }
        },

        updateActiveInstructionUI(activeId) {
            // Update gem items in sidebar
            const gemsList = this.dom.get('gemsList');
            if (gemsList) {
                gemsList.querySelectorAll('.gem-item').forEach(item => {
                    if (activeId && item.dataset.gemId === activeId) {
                        item.classList.add('active');
                    } else {
                        item.classList.remove('active');
                    }
                });
            }

            // Update header indicator
            this.updateHeaderIndicator();
        },

        updateHeaderIndicator() {
            // Remove existing indicator
            let indicator = document.getElementById('activeGemIndicator');
            if (indicator) {
                indicator.remove();
            }

            // Add new indicator if instruction is active
            const activeInstruction = this.getActiveInstruction();
            if (activeInstruction) {
                const modelSelect = document.getElementById('modelSelect');
                if (modelSelect && modelSelect.parentElement) {
                    indicator = document.createElement('div');
                    indicator.id = 'activeGemIndicator';
                    indicator.className = 'active-gem-indicator';
                    indicator.innerHTML = `
                        <span class="gem-indicator-icon">${activeInstruction.icon}</span>
                        <span class="gem-indicator-name">${activeInstruction.name}</span>
                        <button class="gem-indicator-close" title="Deactivate instruction">✕</button>
                    `;

                    // Add click handler to close button
                    indicator.querySelector('.gem-indicator-close').onclick = () => {
                        this.app.state.currentInstruction = null;
                        this.updateActiveInstructionUI(null);
                        const notifications = this.app.getModule('ui/notifications');
                        if (notifications) {
                            notifications.showInfo('Custom instruction deactivated');
                        }
                    };

                    modelSelect.parentElement.insertBefore(indicator, modelSelect.nextSibling);
                }
            }
        },

        removeInstruction(instructionId) {
            this.instructions = this.instructions.filter(instruction => instruction.id !== instructionId);
            this.saveInstructions();
            this.renderInstructions();

            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.showInfo('Instruction removed');
            }
        },

        showInstructionModal(editingInstruction = null) {
            // Create modal if doesn't exist
            let modal = document.getElementById('gem-modal');
            if (!modal) {
                modal = this.createInstructionModal();
                document.body.appendChild(modal);
            }

            modal.classList.add('open');
        },

        createFormGroup(labelText, id, type, placeholder, maxLength = null, rows = null) {
            const group = document.createElement('div');
            group.className = 'gem-form-group';

            const label = document.createElement('label');
            label.textContent = labelText;
            group.appendChild(label);

            let input;
            if (type === 'textarea') {
                input = document.createElement('textarea');
                if (rows) input.rows = rows;
            } else {
                input = document.createElement('input');
                input.type = 'text';
                if (maxLength) input.maxLength = maxLength;
            }

            input.id = id;
            input.placeholder = placeholder;
            group.appendChild(input);

            return group;
        },

        createInstructionModal() {
            const modal = document.createElement('div');
            modal.id = 'gem-modal';
            modal.className = 'gem-modal';

            // Create modal content container
            const content = document.createElement('div');
            content.className = 'gem-modal-content';

            // Title
            const title = document.createElement('h3');
            title.textContent = 'Create Custom Instruction';
            content.appendChild(title);

            // Name field
            const nameGroup = this.createFormGroup('Name', 'gem-name', 'input', 'e.g., Math Helper');
            content.appendChild(nameGroup);

            // Icon field
            const iconGroup = this.createFormGroup('Icon', 'gem-icon', 'input', 'e.g., 🔢', 2);
            content.appendChild(iconGroup);

            // Prompt field
            const promptGroup = this.createFormGroup('System Prompt', 'gem-prompt', 'textarea', 'Define the assistant\'s behavior...', null, 4);
            content.appendChild(promptGroup);

            // Initial message field
            const initialGroup = this.createFormGroup('Initial Message (optional)', 'gem-initial', 'input', 'e.g., How can I help you today?');
            content.appendChild(initialGroup);

            // Buttons
            const buttons = document.createElement('div');
            buttons.className = 'gem-modal-buttons';

            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'gem-modal-btn secondary';
            cancelBtn.textContent = 'Cancel';
            cancelBtn.onclick = () => document.getElementById('gem-modal').classList.remove('open');
            buttons.appendChild(cancelBtn);

            const saveBtn = document.createElement('button');
            saveBtn.className = 'gem-modal-btn primary';
            saveBtn.id = 'gem-save-btn';
            saveBtn.textContent = 'Create Instruction';
            saveBtn.onclick = () => this.saveInstruction();
            buttons.appendChild(saveBtn);

            content.appendChild(buttons);
            modal.appendChild(content);

            // Add styles for modal
            const style = document.createElement('style');
            style.textContent = `
                .gem-form-group {
                    margin-bottom: 16px;
                }

                .gem-form-group label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: var(--text-primary);
                }

                .gem-form-group input,
                .gem-form-group textarea {
                    width: 100%;
                    padding: 10px;
                    background: var(--bg-tertiary);
                    border: 1px solid var(--border-color);
                    border-radius: 8px;
                    color: var(--text-primary);
                    font-size: 14px;
                    font-family: inherit;
                }

                .gem-form-group input:focus,
                .gem-form-group textarea:focus {
                    outline: none;
                    border-color: var(--accent-primary);
                }

                .gem-modal-buttons {
                    display: flex;
                    gap: 12px;
                    justify-content: flex-end;
                    margin-top: 24px;
                }

                .gem-modal-btn {
                    padding: 10px 20px;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: 500;
                    transition: all 0.3s;
                }

                .gem-modal-btn.primary {
                    background: linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-purple) 100%);
                    color: white;
                }

                .gem-modal-btn.primary:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
                }

                .gem-modal-btn.secondary {
                    background: var(--bg-tertiary);
                    color: var(--text-primary);
                    border: 1px solid var(--border-color);
                }

                .gem-modal-btn.secondary:hover {
                    background: #374151;
                }
            `;
            document.head.appendChild(style);

            return modal;
        },

        saveInstruction(editingInstruction = null) {
            const modal = document.getElementById('gem-modal');
            const editingInstructionId = modal ? modal.dataset.editingInstructionId : null;
            const name = document.getElementById('gem-name').value.trim();
            const icon = document.getElementById('gem-icon').value.trim() || '◈';
            const prompt = document.getElementById('gem-prompt').value.trim();
            const initialPrompt = document.getElementById('gem-initial').value.trim();

            if (!name || !prompt) {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showError('Name and prompt are required');
                }
                return;
            }

            if (editingInstructionId) {
                // Update existing instruction
                const instructionIndex = this.instructions.findIndex(g => g.id === editingInstructionId);
                if (instructionIndex !== -1) {
                    this.instructions[instructionIndex] = {
                        ...this.instructions[instructionIndex],
                        name: name,
                        icon: icon,
                        prompt: prompt,
                        initialPrompt: initialPrompt || undefined
                    };

                    // Save changes
                    if (this.instructions[instructionIndex].custom) {
                        this.saveInstructions();
                    } else {
                        this.saveInstructionOverrides();
                    }

                    const notifications = this.app.getModule('ui/notifications');
                    if (notifications) {
                        notifications.showSuccess(`Updated ${name} instruction`);
                    }
                }
            } else {
                // Create new instruction
                const newInstruction = {
                    id: 'custom_' + Date.now(),
                    name: name,
                    icon: icon,
                    prompt: prompt,
                    initialPrompt: initialPrompt,
                    custom: true
                };

                this.instructions.push(newInstruction);
                this.saveInstructions();

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showSuccess(`Created ${name} instruction`);
                }
            }

            this.renderInstructions();

            // Close modal
            document.getElementById('gem-modal').classList.remove('open');

            // Clear form
            document.getElementById('gem-name').value = '';
            document.getElementById('gem-icon').value = '';
            document.getElementById('gem-prompt').value = '';
            document.getElementById('gem-initial').value = '';
        },

        getActiveInstruction() {
            return this.app.state.currentInstruction || null;
        },

        getSystemPrompt() {
            const activeInstruction = this.getActiveInstruction();
            return activeInstruction ? activeInstruction.prompt : '';
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/gems', gems);
    }
})();