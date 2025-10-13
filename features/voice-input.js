// Enhanced Voice Input Module
(function() {
    const voiceInput = {
        name: 'features/voice-input',
        recognition: null,
        isRecording: false,
        finalTranscript: '',
        interimTranscript: '',
        silenceTimer: null,

        // Configuration
        config: {
            continuous: true,  // Keep listening until manually stopped
            interimResults: true,  // Show text as speaking
            maxAlternatives: 1,
            silenceTimeout: 2000,  // Stop after 2 seconds of silence
            autoSend: false,  // Don't auto-send after recording
            languages: {
                'en-US': 'English (US)',
                'en-GB': 'English (UK)',
                'es-ES': 'Spanish',
                'fr-FR': 'French',
                'de-DE': 'German',
                'it-IT': 'Italian',
                'pt-BR': 'Portuguese (Brazil)',
                'ru-RU': 'Russian',
                'zh-CN': 'Chinese (Mandarin)',
                'ja-JP': 'Japanese',
                'ko-KR': 'Korean',
                'ar-SA': 'Arabic',
                'hi-IN': 'Hindi'
            }
        },

        init(app) {
            console.log('[Voice-Input] Initializing enhanced voice input');
            this.app = app;
            this.dom = app.getModule('dom');
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');

            // Check browser support
            this.checkBrowserSupport();

            // Load saved language preference
            this.loadLanguagePreference();

            // Setup UI enhancements
            this.setupUI();

            // Subscribe to events
            this.setupEventHandlers();

            return this;
        },

        checkBrowserSupport() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

            if (!SpeechRecognition) {
                console.warn('[Voice-Input] Speech Recognition not supported');
                this.supported = false;
                // Hide voice button if not supported
                const voiceBtn = this.dom?.get('voiceBtn');
                if (voiceBtn) {
                    voiceBtn.style.display = 'none';
                }
                return false;
            }

            this.supported = true;
            this.SpeechRecognition = SpeechRecognition;
            return true;
        },

        loadLanguagePreference() {
            const savedLang = this.storage?.get('voice_language');
            this.currentLanguage = savedLang || navigator.language || 'en-US';

            // Validate language is supported
            if (!this.config.languages[this.currentLanguage]) {
                this.currentLanguage = 'en-US';
            }
        },

        setupUI() {
            // Add language selector next to voice button
            this.createLanguageSelector();

            // Enhance voice button
            this.enhanceVoiceButton();

            // Add visual indicator for recording
            this.createRecordingIndicator();
        },

        createLanguageSelector() {
            const voiceBtn = this.dom?.get('voiceBtn');
            if (!voiceBtn || !this.supported) return;

            // Check if already exists
            if (this.dom.get('voiceLangSelect')) return;

            const select = document.createElement('select');
            select.id = 'voiceLangSelect';
            select.className = 'voice-lang-select';
            select.style.cssText = `
                display: none;
                margin-left: 5px;
                padding: 2px;
                border: 1px solid var(--border-primary);
                background: var(--bg-secondary);
                color: var(--text-primary);
                border-radius: 4px;
                font-size: 12px;
            `;

            // Add language options
            Object.entries(this.config.languages).forEach(([code, name]) => {
                const option = document.createElement('option');
                option.value = code;
                option.textContent = name;
                if (code === this.currentLanguage) {
                    option.selected = true;
                }
                select.appendChild(option);
            });

            // Handle language change
            select.addEventListener('change', (e) => {
                this.currentLanguage = e.target.value;
                this.storage?.set('voice_language', this.currentLanguage);
                console.log('[Voice-Input] Language changed to:', this.currentLanguage);
            });

            voiceBtn.parentElement.insertBefore(select, voiceBtn.nextSibling);
        },

        enhanceVoiceButton() {
            const voiceBtn = this.dom?.get('voiceBtn');
            if (!voiceBtn || !this.supported) return;

            // Add long-press for settings
            let longPressTimer;

            voiceBtn.addEventListener('mousedown', () => {
                longPressTimer = setTimeout(() => {
                    this.showVoiceSettings();
                }, 1000); // Long press for 1 second
            });

            voiceBtn.addEventListener('mouseup', () => {
                clearTimeout(longPressTimer);
            });

            voiceBtn.addEventListener('mouseleave', () => {
                clearTimeout(longPressTimer);
            });
        },

        createRecordingIndicator() {
            // Check if already exists
            if (this.dom?.get('recordingIndicator')) return;

            const indicator = document.createElement('div');
            indicator.id = 'recordingIndicator';
            indicator.className = 'recording-indicator';
            indicator.style.cssText = `
                display: none;
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 10px 15px;
                background: rgba(255, 0, 0, 0.9);
                color: white;
                border-radius: 20px;
                font-size: 14px;
                z-index: 10000;
                animation: pulse 1s infinite;
            `;
            indicator.innerHTML = '🔴 Recording... Click to stop';

            // Add click to stop
            indicator.addEventListener('click', () => {
                this.stopRecording();
            });

            document.body.appendChild(indicator);

            // Add pulse animation
            const style = document.createElement('style');
            style.textContent = `
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.7; }
                    100% { opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        },

        setupEventHandlers() {
            // Subscribe to voice button click
            this.events?.subscribe('voiceButtonClicked', () => {
                this.toggleRecording();
            });

            // Override the default voice button handler
            const voiceBtn = this.dom?.get('voiceBtn');
            if (voiceBtn) {
                // Remove existing listeners
                const newBtn = voiceBtn.cloneNode(true);
                voiceBtn.parentNode.replaceChild(newBtn, voiceBtn);

                // Add new enhanced handler
                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggleRecording();
                });
            }
        },

        toggleRecording() {
            if (!this.supported) {
                this.showError('Voice input is not supported in your browser');
                return;
            }

            if (this.isRecording) {
                this.stopRecording();
            } else {
                this.startRecording();
            }
        },

        async startRecording() {
            console.log('[Voice-Input] Starting recording');

            try {
                // Request microphone permission
                await navigator.mediaDevices.getUserMedia({ audio: true });

                // Create new recognition instance
                this.recognition = new this.SpeechRecognition();
                this.recognition.continuous = this.config.continuous;
                this.recognition.interimResults = this.config.interimResults;
                this.recognition.maxAlternatives = this.config.maxAlternatives;
                this.recognition.lang = this.currentLanguage;

                // Reset transcripts
                this.finalTranscript = '';
                this.interimTranscript = '';

                // Get current input value
                const userInput = this.dom?.get('userInput');
                if (userInput) {
                    this.originalText = userInput.value;
                }

                // Setup event handlers
                this.setupRecognitionHandlers();

                // Start recognition
                this.recognition.start();
                this.isRecording = true;

                // Update UI
                this.updateUIForRecording(true);

            } catch (error) {
                console.error('[Voice-Input] Error starting recording:', error);

                if (error.name === 'NotAllowedError') {
                    this.showError('Microphone access denied. Please enable microphone permissions.');
                } else {
                    this.showError('Failed to start voice input: ' + error.message);
                }
            }
        },

        setupRecognitionHandlers() {
            if (!this.recognition) return;

            this.recognition.onstart = () => {
                console.log('[Voice-Input] Recognition started');
                this.resetSilenceTimer();
            };

            this.recognition.onresult = (event) => {
                this.interimTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;

                    if (event.results[i].isFinal) {
                        this.finalTranscript += transcript + ' ';
                    } else {
                        this.interimTranscript += transcript;
                    }
                }

                // Update input field
                this.updateInputField();

                // Reset silence timer
                this.resetSilenceTimer();
            };

            this.recognition.onerror = (event) => {
                console.error('[Voice-Input] Recognition error:', event.error);

                if (event.error === 'no-speech') {
                    this.showInfo('No speech detected. Please try again.');
                } else if (event.error === 'not-allowed') {
                    this.showError('Microphone access denied.');
                } else if (event.error === 'network') {
                    this.showError('Network error. Please check your connection.');
                } else {
                    this.showError('Voice input error: ' + event.error);
                }

                this.stopRecording();
            };

            this.recognition.onend = () => {
                console.log('[Voice-Input] Recognition ended');
                this.stopRecording();
            };

            this.recognition.onspeechend = () => {
                console.log('[Voice-Input] Speech ended');
                // Don't immediately stop, wait for silence timeout
            };
        },

        updateInputField() {
            const userInput = this.dom?.get('userInput');
            if (!userInput) return;

            // Combine original text (if any), final transcript, and interim transcript
            const fullText = this.originalText + this.finalTranscript + this.interimTranscript;
            userInput.value = fullText.trim();

            // Trigger auto-resize
            const event = new Event('input', { bubbles: true });
            userInput.dispatchEvent(event);

            // Auto-scroll to bottom
            userInput.scrollTop = userInput.scrollHeight;
        },

        resetSilenceTimer() {
            // Clear existing timer
            if (this.silenceTimer) {
                clearTimeout(this.silenceTimer);
            }

            // Set new timer
            this.silenceTimer = setTimeout(() => {
                console.log('[Voice-Input] Silence detected, stopping');
                this.stopRecording();
            }, this.config.silenceTimeout);
        },

        stopRecording() {
            console.log('[Voice-Input] Stopping recording');

            this.isRecording = false;

            // Stop recognition
            if (this.recognition) {
                this.recognition.stop();
                this.recognition = null;
            }

            // Clear timers
            if (this.silenceTimer) {
                clearTimeout(this.silenceTimer);
                this.silenceTimer = null;
            }

            // Update UI
            this.updateUIForRecording(false);

            // Focus input field
            const userInput = this.dom?.get('userInput');
            if (userInput) {
                userInput.focus();
            }
        },

        updateUIForRecording(isRecording) {
            const voiceBtn = this.dom?.get('voiceBtn');
            const indicator = this.dom?.get('recordingIndicator');
            const langSelect = this.dom?.get('voiceLangSelect');

            if (isRecording) {
                // Update button
                if (voiceBtn) {
                    voiceBtn.textContent = '⏹️';
                    voiceBtn.style.color = 'var(--accent-error)';
                    voiceBtn.title = 'Stop recording';
                }

                // Show indicator
                if (indicator) {
                    indicator.style.display = 'block';
                    indicator.textContent = `🔴 Recording (${this.config.languages[this.currentLanguage]})... Click to stop`;
                }

                // Hide language selector
                if (langSelect) {
                    langSelect.style.display = 'none';
                }
            } else {
                // Reset button
                if (voiceBtn) {
                    voiceBtn.textContent = '🎤';
                    voiceBtn.style.color = '';
                    voiceBtn.title = 'Start voice input (hold for settings)';
                }

                // Hide indicator
                if (indicator) {
                    indicator.style.display = 'none';
                }

                // Show language selector if was visible
                if (langSelect && this.showLangSelector) {
                    langSelect.style.display = 'inline-block';
                }
            }
        },

        showVoiceSettings() {
            const langSelect = this.dom?.get('voiceLangSelect');
            if (langSelect) {
                this.showLangSelector = !this.showLangSelector;
                langSelect.style.display = this.showLangSelector ? 'inline-block' : 'none';

                if (this.showLangSelector) {
                    this.showInfo('Select voice input language');
                }
            }
        },

        showError(message) {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.show(message, 'error');
            } else {
                console.error('[Voice-Input]', message);
            }
        },

        showInfo(message) {
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                notifications.show(message, 'info');
            } else {
                console.log('[Voice-Input]', message);
            }
        },

        cleanup() {
            console.log('[Voice-Input] Cleaning up');

            // Stop any ongoing recording
            if (this.isRecording) {
                this.stopRecording();
            }

            // Remove UI elements
            const indicator = this.dom?.get('recordingIndicator');
            if (indicator) {
                indicator.remove();
            }

            const langSelect = this.dom?.get('voiceLangSelect');
            if (langSelect) {
                langSelect.remove();
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/voice-input', voiceInput);
    }
})();