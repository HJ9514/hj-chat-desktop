// Audio and Haptic Feedback Module
// Adds sound effects and haptic feedback for better user experience

(function() {
    const audio = {
        name: 'enhancements/audio',

        init(app) {
            console.log('[Audio] Initializing audio and haptic feedback');
            this.app = app;
            this.enabled = this.loadPreference();
            this.setupAudioContext();
            this.createSounds();
            this.setupEventListeners();
            this.setupHaptics();
            return this;
        },

        loadPreference() {
            const saved = localStorage.getItem('hj_chat_sound_enabled');
            return saved === null ? true : saved === 'true';
        },

        savePreference(enabled) {
            this.enabled = enabled;
            localStorage.setItem('hj_chat_sound_enabled', enabled);
        },

        setupAudioContext() {
            // Create Web Audio API context
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.audioContext = new AudioContext();
                this.masterGain = this.audioContext.createGain();
                this.masterGain.gain.value = 0.3; // Master volume
                this.masterGain.connect(this.audioContext.destination);
            }
        },

        createSounds() {
            this.sounds = {
                messageSent: this.createTone(800, 0.1, 'sine'),
                messageReceived: this.createTone(600, 0.15, 'sine'),
                notification: this.createTone(1000, 0.2, 'triangle'),
                error: this.createTone(300, 0.3, 'sawtooth'),
                success: this.createChime([800, 1000, 1200], 0.1),
                click: this.createClick(),
                typing: this.createTypingSound(),
                delete: this.createTone(200, 0.2, 'square'),
                hover: this.createTone(1500, 0.05, 'sine')
            };
        },

        createTone(frequency, duration, type = 'sine') {
            return () => {
                if (!this.enabled || !this.audioContext) return;

                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();

                oscillator.type = type;
                oscillator.frequency.value = frequency;

                // Envelope
                gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.2, this.audioContext.currentTime + 0.01);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

                oscillator.connect(gainNode);
                gainNode.connect(this.masterGain);

                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + duration);
            };
        },

        createChime(frequencies, duration) {
            return () => {
                if (!this.enabled || !this.audioContext) return;

                frequencies.forEach((freq, index) => {
                    setTimeout(() => {
                        this.createTone(freq, duration, 'sine')();
                    }, index * 50);
                });
            };
        },

        createClick() {
            return () => {
                if (!this.enabled || !this.audioContext) return;

                const buffer = this.audioContext.createBuffer(1, 4410, 44100);
                const data = buffer.getChannelData(0);

                // Generate click sound
                for (let i = 0; i < 4410; i++) {
                    data[i] = Math.random() * 2 - 1;
                    data[i] *= Math.exp(-i / 1000);
                }

                const source = this.audioContext.createBufferSource();
                source.buffer = buffer;
                source.connect(this.masterGain);
                source.start();
            };
        },

        createTypingSound() {
            return () => {
                if (!this.enabled || !this.audioContext) return;

                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();

                oscillator.type = 'square';
                oscillator.frequency.value = 50 + Math.random() * 50;

                gainNode.gain.value = 0.02;

                oscillator.connect(gainNode);
                gainNode.connect(this.masterGain);

                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.01);
            };
        },

        playSound(soundName) {
            const sound = this.sounds[soundName];
            if (sound && this.enabled) {
                // Resume audio context if suspended (browser autoplay policy)
                if (this.audioContext && this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }
                sound();
            }
        },

        setupEventListeners() {
            // Message events
            this.app.events.subscribe('messageSent', () => {
                this.playSound('messageSent');
                this.triggerHaptic('light');
            });

            this.app.events.subscribe('messageReceived', () => {
                this.playSound('messageReceived');
                this.triggerHaptic('medium');
            });

            // UI events
            this.app.events.subscribe('notification', (data) => {
                if (data.type === 'error') {
                    this.playSound('error');
                    this.triggerHaptic('heavy');
                } else if (data.type === 'success') {
                    this.playSound('success');
                    this.triggerHaptic('light');
                } else {
                    this.playSound('notification');
                    this.triggerHaptic('light');
                }
            });

            this.app.events.subscribe('chatDeleted', () => {
                this.playSound('delete');
                this.triggerHaptic('medium');
            });

            // Button clicks
            document.addEventListener('click', (e) => {
                if (e.target.matches('button, .btn, .btn-icon, .btn-primary')) {
                    this.playSound('click');
                    this.triggerHaptic('light');
                }
            });

            // Hover effects
            let hoverTimeout;
            document.addEventListener('mouseover', (e) => {
                if (e.target.matches('.chat-item, .gem-item, button')) {
                    clearTimeout(hoverTimeout);
                    hoverTimeout = setTimeout(() => {
                        this.playSound('hover');
                    }, 50);
                }
            });

            // Typing sounds
            const messageInput = document.getElementById('messageInput') || document.getElementById('userInput');
            if (messageInput) {
                let lastKeyTime = 0;
                messageInput.addEventListener('keydown', (e) => {
                    if (e.key.length === 1) { // Only for character keys
                        const now = Date.now();
                        if (now - lastKeyTime > 50) { // Throttle
                            this.playSound('typing');
                            lastKeyTime = now;
                        }
                    }
                });
            }

            // Enable/disable sounds
            this.app.events.subscribe('toggleSounds', () => {
                this.enabled = !this.enabled;
                this.savePreference(this.enabled);

                const notifications = this.app.getModule('ui/notifications');
                if (notifications) {
                    notifications.showInfo(`Sounds ${this.enabled ? 'enabled' : 'disabled'}`);
                }

                if (this.enabled) {
                    this.playSound('success');
                }
            });
        },

        setupHaptics() {
            // Check for haptic feedback support
            this.hapticSupport = 'vibrate' in navigator;

            if (this.hapticSupport) {
                console.log('[Audio] Haptic feedback available');
            }
        },

        triggerHaptic(intensity = 'light') {
            if (!this.hapticSupport || !this.enabled) return;

            const patterns = {
                light: [10],
                medium: [20],
                heavy: [30],
                double: [20, 20, 20],
                success: [10, 10, 10, 10, 10],
                error: [50, 100, 50]
            };

            const pattern = patterns[intensity] || patterns.light;

            try {
                navigator.vibrate(pattern);
            } catch (e) {
                // Fail silently if vibration is not supported
            }
        },

        // Create audio visualizer
        createVisualizer(container) {
            if (!this.audioContext) return;

            const analyser = this.audioContext.createAnalyser();
            analyser.fftSize = 256;
            this.masterGain.connect(analyser);

            const canvas = document.createElement('canvas');
            canvas.width = 200;
            canvas.height = 50;
            canvas.style.width = '100%';
            canvas.style.height = '50px';
            container.appendChild(canvas);

            const ctx = canvas.getContext('2d');
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const draw = () => {
                requestAnimationFrame(draw);

                analyser.getByteFrequencyData(dataArray);

                ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const barWidth = (canvas.width / bufferLength) * 2.5;
                let barHeight;
                let x = 0;

                for (let i = 0; i < bufferLength; i++) {
                    barHeight = dataArray[i] / 255 * canvas.height;

                    const r = barHeight + 25 * (i / bufferLength);
                    const g = 250 * (i / bufferLength);
                    const b = 50;

                    ctx.fillStyle = `rgb(${r},${g},${b})`;
                    ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

                    x += barWidth + 1;
                }
            };

            draw();
        },

        // Add sound control to UI (currently disabled to avoid UI clutter)
        addSoundToggle() {
            // Commented out to prevent adding extra buttons
            // Can be re-enabled if sound toggle is needed in the UI
            /*
            const button = document.createElement('button');
            button.id = 'soundToggle';
            button.className = 'btn-icon';
            button.title = 'Toggle sounds';
            button.textContent = this.enabled ? '🔊' : '🔇';

            button.addEventListener('click', () => {
                this.app.events.publish('toggleSounds');
                button.textContent = this.enabled ? '🔊' : '🔇';
            });

            const headerActions = document.querySelector('.header-actions');
            if (headerActions) {
                headerActions.insertBefore(button, headerActions.firstChild);
            }

            return button;
            */
        },

        // Preload sounds for better performance
        preloadSounds() {
            // Trigger each sound at volume 0 to preload
            const oldVolume = this.masterGain.gain.value;
            this.masterGain.gain.value = 0;

            Object.keys(this.sounds).forEach(sound => {
                this.playSound(sound);
            });

            setTimeout(() => {
                this.masterGain.gain.value = oldVolume;
            }, 100);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/audio', audio);
    }
})();