// Input UI Module
// Handles input area functionality and file attachments

(function() {
    const input = {
        name: 'ui/input',
        listeners: [],
        cleanupFunctions: [],

        init(app) {
            console.log('[Input] Initializing input module');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.cleanup = app.getModule('cleanup');
            this.security = app.getModule('utils/security');
            this.setupEventHandlers();
            this.setupInputArea();
            this.setupDragAndDrop();
            return this;
        },

        setupEventHandlers() {
            // Use cleanup manager for all event listeners
            
            // Attach button click
            const attachBtn = this.dom.get('attachBtn');
            if (attachBtn) {
                const attachHandler = () => {
                    const fileInput = this.dom.get('fileInput');
                    if (fileInput) fileInput.click();
                };
                
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(attachBtn, 'click', attachHandler)
                    );
                } else {
                    attachBtn.addEventListener('click', attachHandler);
                    this.listeners.push({ element: attachBtn, event: 'click', handler: attachHandler });
                }
            }

            // Voice button
            const voiceBtn = this.dom.get('voiceBtn');
            if (voiceBtn) {
                const voiceHandler = () => this.startVoiceInput();
                
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(voiceBtn, 'click', voiceHandler)
                    );
                } else {
                    voiceBtn.addEventListener('click', voiceHandler);
                    this.listeners.push({ element: voiceBtn, event: 'click', handler: voiceHandler });
                }
            }

            // File selection - subscribe using events system which handles cleanup
            this.events.subscribe('filesSelected', (files) => {
                this.handleFileSelection(files);
            });

            // Handle Enter key for sending
            const userInput = this.dom.get('userInput');
            if (userInput) {
                const keydownHandler = (e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        this.events.publish('sendMessage');
                    }
                };
                
                if (this.cleanup) {
                    this.cleanupFunctions.push(
                        this.cleanup.addEventListener(userInput, 'keydown', keydownHandler)
                    );
                } else {
                    userInput.addEventListener('keydown', keydownHandler);
                    this.listeners.push({ element: userInput, event: 'keydown', handler: keydownHandler });
                }
            }
        },

        setupInputArea() {
            const userInput = this.dom.get('userInput');
            if (userInput) {
                // Auto-resize textarea like V2 but with 3cm limit
                console.log('[Input] Setting up auto-resize textarea');
                this.setupAutoResize();
            }
        },

        setupAutoResize() {
            const userInput = this.dom.get('userInput');
            if (!userInput) return;

            // Auto-resize function with debouncing to prevent excessive calls
            const autoResize = this.app.getModule('utils/helpers')?.debounce(() => {
                // Reset height to calculate new height
                userInput.style.height = 'auto';

                // Calculate new height (limited to max-height)
                const newHeight = Math.min(userInput.scrollHeight, 80); // 80px ≈ 3cm
                userInput.style.height = newHeight + 'px';

                // Show scrollbar only if content exceeds max height
                if (userInput.scrollHeight > 80) {
                    userInput.style.overflowY = 'scroll';
                } else {
                    userInput.style.overflowY = 'hidden';
                }
            }, 16) || (() => {  // Fallback if debounce not available
                userInput.style.height = 'auto';
                const newHeight = Math.min(userInput.scrollHeight, 80);
                userInput.style.height = newHeight + 'px';
                userInput.style.overflowY = userInput.scrollHeight > 80 ? 'scroll' : 'hidden';
            });

            // Apply auto-resize on input and paste
            const pasteHandler = () => {
                if (this.cleanup) {
                    this.cleanup.setTimeout(autoResize, 1);
                } else {
                    setTimeout(autoResize, 1);
                }
            };

            if (this.cleanup) {
                this.cleanupFunctions.push(
                    this.cleanup.addEventListener(userInput, 'input', autoResize)
                );
                this.cleanupFunctions.push(
                    this.cleanup.addEventListener(userInput, 'paste', pasteHandler)
                );
            } else {
                userInput.addEventListener('input', autoResize);
                userInput.addEventListener('paste', pasteHandler);
                this.listeners.push({ element: userInput, event: 'input', handler: autoResize });
                this.listeners.push({ element: userInput, event: 'paste', handler: pasteHandler });
            }

            // Initial resize
            autoResize();
        },

        async handleFileSelection(files) {
            if (!files || files.length === 0) return;

            console.log('[Input] Files selected:', files.length);

            // Add to attached files
            if (!this.app.state.attachedFiles) {
                this.app.state.attachedFiles = [];
            }

            const notifications = this.app.getModule('ui/notifications');
            let rejected = [];
            let accepted = [];

            // Use FileValidator for secure validation
            const validator = window.FileValidator;
            if (!validator) {
                console.error('[Input] FileValidator not available');
                notifications?.show('File validation system not available', 'error');
                return;
            }

            // Process files with enhanced security validation
            for (const file of Array.from(files)) {
                try {
                    // Perform comprehensive validation
                    const validation = await validator.validateFile(file, {
                        strict: true,
                        checkMagicNumbers: true,
                        maxSize: this.app.config?.storage?.maxFileSize || 10 * 1024 * 1024
                    });

                    if (!validation.valid) {
                        rejected.push(`${validator.sanitizeFilename(file.name)}: ${validation.errors.join(', ')}`);
                        continue;
                    }

                    // Show warnings if any
                    if (validation.warnings && validation.warnings.length > 0) {
                        console.warn(`[Input] File warnings for ${file.name}:`, validation.warnings);
                    }

                    // Sanitize filename for display
                    const safeName = validator.sanitizeFilename(file.name);

                    // Check for duplicates
                    const isDuplicate = this.app.state.attachedFiles.some(f =>
                        f.name === safeName && f.size === file.size
                    );

                    if (isDuplicate) {
                        rejected.push(`${safeName} is already attached`);
                        continue;
                    }

                    // Limit total number of attachments
                    if (this.app.state.attachedFiles.length >= 10) {
                        rejected.push('Maximum 10 files can be attached');
                        break;
                    }

                    // Add valid file with sanitized name
                    this.app.state.attachedFiles.push({
                        name: safeName,
                        originalName: file.name,
                        size: file.size,
                        type: file.type || 'application/octet-stream',
                        file: file
                    });
                    accepted.push(safeName);
                } catch (error) {
                    console.error(`[Input] Error processing file ${file.name}:`, error);
                    rejected.push(`${file.name}: Processing error`);
                }
            }

            // Show notification for rejected files
            if (rejected.length > 0 && notifications) {
                notifications.showWarning(`Some files were rejected:\n${rejected.join('\n')}`);
            }

            this.updateAttachedFiles();
        },

        formatFileSize(bytes) {
            if (bytes < 1024) return bytes + ' bytes';
            if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
            return Math.round(bytes / (1024 * 1024)) + ' MB';
        },

        async updateAttachedFiles() {
            const attachedFilesDiv = this.dom.get('attachedFiles');
            if (!attachedFilesDiv) return;

            // Clear existing using cleanup
            if (this.cleanup) {
                this.cleanup.cleanupElement(attachedFilesDiv);
            } else {
                this.dom.clear(attachedFilesDiv);
            }

            if (!this.app.state.attachedFiles || this.app.state.attachedFiles.length === 0) {
                attachedFilesDiv.style.display = 'none';
                return;
            }

            attachedFilesDiv.style.display = 'flex';

            // Add file items with enhanced previews
            for (let index = 0; index < this.app.state.attachedFiles.length; index++) {
                const fileData = this.app.state.attachedFiles[index];
                const fileDiv = await this.createFilePreview(fileData, index);
                attachedFilesDiv.appendChild(fileDiv);
            }
        },

        async createFilePreview(fileData, index) {
            const fileDiv = this.dom.create('div', 'attached-file');
            fileDiv.setAttribute('role', 'listitem');
            fileDiv.setAttribute('aria-label', `Attached file: ${fileData.name}`);

            // Preview container
            const previewDiv = this.dom.create('div', 'file-preview');

            // Image thumbnail or file icon
            if (fileData.type.startsWith('image/')) {
                const thumbnail = await this.createImageThumbnail(fileData.file);
                if (thumbnail) {
                    previewDiv.appendChild(thumbnail);
                } else {
                    const iconSpan = this.dom.create('span', 'file-icon large');
                    iconSpan.textContent = this.getFileIcon(fileData.type);
                    previewDiv.appendChild(iconSpan);
                }
            } else if (fileData.type.includes('pdf')) {
                // PDF preview card
                const pdfCard = this.createPDFPreview(fileData);
                previewDiv.appendChild(pdfCard);
            } else {
                // Regular file icon
                const iconSpan = this.dom.create('span', 'file-icon large');
                iconSpan.textContent = this.getFileIcon(fileData.type);
                previewDiv.appendChild(iconSpan);
            }

            fileDiv.appendChild(previewDiv);

            // File info container
            const infoDiv = this.dom.create('div', 'file-info');

            const nameSpan = this.dom.create('span', 'file-name');
            nameSpan.textContent = fileData.name;
            nameSpan.title = fileData.originalName || fileData.name;

            const sizeSpan = this.dom.create('span', 'file-size');
            sizeSpan.textContent = this.formatFileSize(fileData.size);

            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(sizeSpan);
            fileDiv.appendChild(infoDiv);

            // Remove button
            const removeBtn = this.dom.create('button', 'file-remove-btn');
            removeBtn.textContent = '✕';
            removeBtn.type = 'button';
            removeBtn.setAttribute('aria-label', `Remove ${fileData.name}`);
            removeBtn.title = 'Remove file';

            const removeHandler = () => this.removeFile(index);
            if (this.cleanup) {
                this.cleanup.addEventListener(removeBtn, 'click', removeHandler);
            } else {
                removeBtn.addEventListener('click', removeHandler);
            }

            fileDiv.appendChild(removeBtn);

            return fileDiv;
        },

        async createImageThumbnail(file) {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = this.dom.create('img', 'file-thumbnail');
                    img.src = e.target.result;
                    img.alt = 'Image preview';
                    img.loading = 'lazy';
                    resolve(img);
                };
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(file);
            });
        },

        createPDFPreview(fileData) {
            const pdfCard = this.dom.create('div', 'pdf-preview-card');

            const pdfIcon = this.dom.create('span', 'pdf-icon');
            pdfIcon.textContent = '📑';

            const pdfLabel = this.dom.create('span', 'pdf-label');
            pdfLabel.textContent = 'PDF';

            pdfCard.appendChild(pdfIcon);
            pdfCard.appendChild(pdfLabel);

            return pdfCard;
        },
        
        sanitizeFilename(filename) {
            // Remove any path components
            filename = filename.split(/[\/\\]/).pop() || 'unnamed';
            
            // Remove dangerous characters but keep the extension
            const parts = filename.split('.');
            const ext = parts.length > 1 ? '.' + parts.pop() : '';
            const name = parts.join('.');
            
            // Sanitize the name part
            const safeName = name
                .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace unsafe chars with underscore
                .substring(0, 100); // Limit length
                
            return safeName + ext;
        },

        getFileIcon(type) {
            // Images
            if (type.startsWith('image/png')) return '🖼️';
            if (type.startsWith('image/jpeg') || type.startsWith('image/jpg')) return '📷';
            if (type.startsWith('image/gif')) return '🎞️';
            if (type.startsWith('image/svg')) return '🎨';
            if (type.startsWith('image/')) return '🖼️';

            // Documents
            if (type.includes('pdf')) return '📑';
            if (type.includes('word') || type.includes('doc')) return '📝';
            if (type.includes('excel') || type.includes('spreadsheet') || type.includes('xls')) return '📊';
            if (type.includes('powerpoint') || type.includes('presentation') || type.includes('ppt')) return '📽️';
            if (type.startsWith('text/')) return '📄';

            // Code files
            if (type.includes('javascript') || type.includes('json')) return '📜';
            if (type.includes('html')) return '🌐';
            if (type.includes('css')) return '🎨';
            if (type.includes('python')) return '🐍';

            // Archives
            if (type.includes('zip')) return '📦';
            if (type.includes('rar') || type.includes('7z') || type.includes('tar') || type.includes('gz')) return '🗜️';

            // Media
            if (type.startsWith('video/')) return '🎬';
            if (type.startsWith('audio/')) return '🎵';

            // Default
            return '📎';
        },

        removeFile(index) {
            if (this.app.state.attachedFiles) {
                this.app.state.attachedFiles.splice(index, 1);
                this.updateAttachedFiles();
            }
        },

        startVoiceInput() {
            console.log('[Input] Starting voice input');

            if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
                this.app.showError('Voice input is not supported in your browser');
                return;
            }

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();

            recognition.continuous = false;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            const voiceBtn = this.dom.get('voiceBtn');
            if (voiceBtn) {
                voiceBtn.style.color = 'var(--accent-error)';
                voiceBtn.textContent = '🔴';
            }

            recognition.onresult = (event) => {
                let transcript = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    transcript += event.results[i][0].transcript;
                }

                const userInput = this.dom.get('userInput');
                if (userInput) {
                    userInput.value = transcript;
                }
            };

            recognition.onerror = (event) => {
                console.error('[Input] Voice recognition error:', event.error);
                this.resetVoiceButton();

                if (event.error === 'not-allowed') {
                    this.app.showError('Microphone access denied. Please enable microphone permissions.');
                } else {
                    this.app.showError(`Voice input error: ${event.error}`);
                }
            };

            recognition.onend = () => {
                this.resetVoiceButton();
            };

            recognition.start();
            this.currentRecognition = recognition;
        },

        resetVoiceButton() {
            const voiceBtn = this.dom.get('voiceBtn');
            if (voiceBtn) {
                voiceBtn.style.color = '';
                voiceBtn.textContent = '🎤';
            }
            this.currentRecognition = null;
        },

        stopVoiceInput() {
            if (this.currentRecognition) {
                this.currentRecognition.stop();
                this.currentRecognition = null;
                this.resetVoiceButton();
            }
        },

        clearInput() {
            const userInput = this.dom.get('userInput');
            if (userInput) {
                userInput.value = '';
            }

            this.app.state.attachedFiles = [];
            this.updateAttachedFiles();
        },

        getInputValue() {
            const userInput = this.dom.get('userInput');
            const value = userInput ? userInput.value.trim() : '';
            
            // Validate input length
            if (value.length > 10000) {
                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showWarning('Message too long. Maximum 10,000 characters.');
                }
                return value.substring(0, 10000);
            }
            
            return value;
        },

        setInputValue(value) {
            const userInput = this.dom.get('userInput');
            if (userInput) {
                // Validate and sanitize input
                if (this.security) {
                    const validation = this.security.validateInput(value, 'text', {
                        maxLength: 10000
                    });
                    
                    if (!validation.valid) {
                        console.warn('[Input] Invalid input:', validation.error);
                        return;
                    }
                }
                
                userInput.value = value;
                
                // Trigger auto-resize
                const event = new Event('input', { bubbles: true });
                userInput.dispatchEvent(event);
            }
        },

        focusInput() {
            const userInput = this.dom.get('userInput');
            if (userInput) {
                userInput.focus();
            }
        },

        // Cleanup method to remove all event listeners
        setupDragAndDrop() {
            console.log('[Input] Setting up drag-and-drop');

            // Create drag overlay
            const overlay = this.dom.create('div', 'drag-overlay');
            overlay.id = 'dragOverlay';

            const content = this.dom.create('div', 'drag-content');

            const icon = this.dom.create('div', 'drag-icon');
            icon.textContent = '📁';

            const text = this.dom.create('div', 'drag-text');
            text.textContent = 'Drop files here';

            const hint = this.dom.create('div', 'drag-hint');
            hint.textContent = 'Release to attach';

            content.appendChild(icon);
            content.appendChild(text);
            content.appendChild(hint);
            overlay.appendChild(content);
            document.body.appendChild(overlay);

            let dragCounter = 0;

            // Prevent default drag behavior on document
            const preventDefaults = (e) => {
                e.preventDefault();
                e.stopPropagation();
            };

            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                document.addEventListener(eventName, preventDefaults, false);
            });

            // Handle drag enter
            document.addEventListener('dragenter', (e) => {
                dragCounter++;
                if (dragCounter === 1) {
                    overlay.classList.add('active');
                }
            });

            // Handle drag leave
            document.addEventListener('dragleave', (e) => {
                dragCounter--;
                if (dragCounter === 0) {
                    overlay.classList.remove('active');
                }
            });

            // Handle drop
            document.addEventListener('drop', (e) => {
                dragCounter = 0;
                overlay.classList.remove('active');

                const files = e.dataTransfer.files;
                if (files && files.length > 0) {
                    this.handleFileSelection(files);
                }
            });
        },

        cleanup() {
            console.log('[Input] Cleaning up event listeners and resources');

            // Remove all tracked event listeners (fallback for non-cleanup manager events)
            this.listeners.forEach(({ element, event, handler }) => {
                if (element && handler) {
                    try {
                        element.removeEventListener(event, handler);
                    } catch (e) {
                        console.warn('[Input] Error removing event listener:', e);
                    }
                }
            });
            this.listeners = [];

            // Stop voice recognition if active
            this.stopVoiceInput();

            // Clear attached files
            if (this.app.state) {
                this.app.state.attachedFiles = [];
            }
            
            // Clear UI elements
            const attachedFilesDiv = this.dom.get('attachedFiles');
            if (attachedFilesDiv && this.cleanup) {
                this.cleanup.cleanupElement(attachedFilesDiv);
            }

            // Run any additional cleanup functions from cleanup manager
            this.cleanupFunctions.forEach(cleanupFn => {
                if (typeof cleanupFn === 'function') {
                    try {
                        cleanupFn();
                    } catch (e) {
                        console.warn('[Input] Error in cleanup function:', e);
                    }
                }
            });
            this.cleanupFunctions = [];
            
            // Clear references to prevent memory leaks
            this.currentRecognition = null;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('ui/input', input);
    }
})();