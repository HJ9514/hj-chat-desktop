// Loading States and Skeleton Screens Module
// Provides smooth loading states and skeleton screens for better UX

(function() {
    const loading = {
        name: 'enhancements/loading',

        init(app) {
            console.log('[Loading] Initializing loading states and skeleton screens');
            this.app = app;
            this.activeLoaders = new Set();
            this.createStyles();
            this.setupLoadingIndicators();
            this.createSkeletonTemplates();
            this.interceptAPIRequests();
            return this;
        },

        createStyles() {
            const style = document.createElement('style');
            style.textContent = `
                /* Skeleton Loading Animation */
                @keyframes skeleton-loading {
                    0% {
                        background-position: -200% 0;
                    }
                    100% {
                        background-position: 200% 0;
                    }
                }

                .skeleton {
                    background: linear-gradient(
                        90deg,
                        var(--bg-tertiary) 25%,
                        var(--bg-hover) 50%,
                        var(--bg-tertiary) 75%
                    );
                    background-size: 200% 100%;
                    animation: skeleton-loading 1.5s ease-in-out infinite;
                    border-radius: var(--radius);
                }

                .skeleton-text {
                    height: 14px;
                    margin-bottom: 8px;
                    border-radius: 4px;
                }

                .skeleton-text:last-child {
                    width: 60%;
                }

                .skeleton-avatar {
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                }

                .skeleton-message {
                    display: flex;
                    gap: 12px;
                    padding: 16px;
                    margin-bottom: 16px;
                }

                .skeleton-message-content {
                    flex: 1;
                }

                .skeleton-chat-item {
                    padding: 12px;
                    margin-bottom: 8px;
                    border-radius: var(--radius);
                    background: var(--bg-tertiary);
                }

                /* Loading Spinner */
                .loading-spinner {
                    display: inline-block;
                    width: 20px;
                    height: 20px;
                    border: 2px solid var(--border-color);
                    border-top-color: var(--accent-primary);
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .loading-spinner.large {
                    width: 40px;
                    height: 40px;
                    border-width: 3px;
                }

                /* Loading Overlay */
                .loading-overlay {
                    position: absolute;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.5);
                    backdrop-filter: blur(2px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 100;
                    opacity: 0;
                    transition: opacity 0.3s;
                }

                .loading-overlay.active {
                    opacity: 1;
                }

                /* Progress Bar */
                .progress-bar {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 3px;
                    background: var(--bg-secondary);
                    z-index: 9999;
                    opacity: 0;
                    transition: opacity 0.3s;
                }

                .progress-bar.active {
                    opacity: 1;
                }

                .progress-bar-fill {
                    height: 100%;
                    background: linear-gradient(90deg, var(--accent-primary), var(--accent-purple));
                    width: 0;
                    transition: width 0.3s ease;
                    box-shadow: 0 0 10px rgba(74, 158, 255, 0.5);
                }

                /* Pulsing Dots */
                .loading-dots {
                    display: inline-flex;
                    gap: 4px;
                }

                .loading-dots span {
                    width: 8px;
                    height: 8px;
                    background: var(--accent-primary);
                    border-radius: 50%;
                    animation: pulse-dot 1.4s ease-in-out infinite both;
                }

                .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
                .loading-dots span:nth-child(2) { animation-delay: -0.16s; }
                .loading-dots span:nth-child(3) { animation-delay: 0; }

                @keyframes pulse-dot {
                    0%, 80%, 100% {
                        transform: scale(0.8);
                        opacity: 0.5;
                    }
                    40% {
                        transform: scale(1);
                        opacity: 1;
                    }
                }

                /* Typing Indicator */
                .typing-indicator {
                    padding: 8px 16px;
                    background: var(--bg-tertiary);
                    border-radius: var(--radius-lg);
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    margin: 8px;
                }

                .typing-indicator-dots {
                    display: flex;
                    gap: 3px;
                }

                .typing-indicator-dots span {
                    width: 6px;
                    height: 6px;
                    background: var(--text-secondary);
                    border-radius: 50%;
                    animation: typing-bounce 1.4s ease-in-out infinite;
                }

                .typing-indicator-dots span:nth-child(1) { animation-delay: 0s; }
                .typing-indicator-dots span:nth-child(2) { animation-delay: 0.2s; }
                .typing-indicator-dots span:nth-child(3) { animation-delay: 0.4s; }

                @keyframes typing-bounce {
                    0%, 60%, 100% {
                        transform: translateY(0);
                    }
                    30% {
                        transform: translateY(-10px);
                    }
                }

                /* Shimmer Effect */
                .shimmer {
                    position: relative;
                    overflow: hidden;
                }

                .shimmer::after {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255, 255, 255, 0.05),
                        transparent
                    );
                    animation: shimmer-slide 2s infinite;
                }

                @keyframes shimmer-slide {
                    0% { left: -100%; }
                    100% { left: 100%; }
                }

                /* Fade In Animation */
                .fade-in {
                    animation: fadeIn 0.3s ease-in;
                }

                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `;
            document.head.appendChild(style);
        },

        setupLoadingIndicators() {
            // Create global progress bar
            this.createProgressBar();

            // Setup loading states for different operations
            this.setupOperationLoaders();

            // Add loading states to buttons
            this.enhanceButtons();
        },

        createProgressBar() {
            const progressBar = document.createElement('div');
            progressBar.className = 'progress-bar';
            progressBar.innerHTML = '<div class="progress-bar-fill"></div>';
            document.body.appendChild(progressBar);

            this.progressBar = progressBar;
            this.progressFill = progressBar.querySelector('.progress-bar-fill');
        },

        showProgress(percent = 0) {
            this.progressBar.classList.add('active');
            this.progressFill.style.width = `${percent}%`;
        },

        hideProgress() {
            this.progressFill.style.width = '100%';
            setTimeout(() => {
                this.progressBar.classList.remove('active');
                this.progressFill.style.width = '0';
            }, 300);
        },

        createSkeletonTemplates() {
            this.skeletons = {
                message: () => this.createMessageSkeleton(),
                chatList: () => this.createChatListSkeleton(),
                gemGrid: () => this.createGemGridSkeleton(),
                input: () => this.createInputSkeleton()
            };
        },

        createMessageSkeleton() {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton-message fade-in';
            skeleton.innerHTML = `
                <div class="skeleton skeleton-avatar"></div>
                <div class="skeleton-message-content">
                    <div class="skeleton skeleton-text" style="width: 80%"></div>
                    <div class="skeleton skeleton-text" style="width: 90%"></div>
                    <div class="skeleton skeleton-text" style="width: 70%"></div>
                </div>
            `;
            return skeleton;
        },

        createChatListSkeleton() {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton-chat-list';

            for (let i = 0; i < 5; i++) {
                const item = document.createElement('div');
                item.className = 'skeleton-chat-item';
                item.innerHTML = `
                    <div class="skeleton skeleton-text" style="width: 60%; height: 16px"></div>
                    <div class="skeleton skeleton-text" style="width: 40%; height: 12px; margin-top: 8px"></div>
                `;
                skeleton.appendChild(item);
            }

            return skeleton;
        },

        createGemGridSkeleton() {
            const skeleton = document.createElement('div');
            skeleton.className = 'gems-grid';

            for (let i = 0; i < 8; i++) {
                const gem = document.createElement('div');
                gem.className = 'gem-item skeleton shimmer';
                gem.style.aspectRatio = '1';
                skeleton.appendChild(gem);
            }

            return skeleton;
        },

        createInputSkeleton() {
            const skeleton = document.createElement('div');
            skeleton.className = 'input-wrapper skeleton';
            skeleton.style.height = '60px';
            skeleton.style.width = '100%';
            return skeleton;
        },

        showSkeleton(container, type) {
            const skeleton = this.skeletons[type]?.();
            if (skeleton && container) {
                container.appendChild(skeleton);
                return skeleton;
            }
        },

        removeSkeleton(skeleton) {
            if (skeleton && skeleton.parentNode) {
                skeleton.classList.add('fade-out');
                setTimeout(() => skeleton.remove(), 300);
            }
        },

        createLoadingSpinner(size = 'default') {
            const spinner = document.createElement('div');
            spinner.className = `loading-spinner ${size === 'large' ? 'large' : ''}`;
            return spinner;
        },

        createLoadingDots() {
            const dots = document.createElement('div');
            dots.className = 'loading-dots';
            dots.innerHTML = '<span></span><span></span><span></span>';
            return dots;
        },

        createTypingIndicator() {
            const indicator = document.createElement('div');
            indicator.className = 'typing-indicator fade-in';
            indicator.innerHTML = `
                <div class="typing-indicator-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                <span style="color: var(--text-secondary); font-size: 12px;">AI is typing</span>
            `;
            return indicator;
        },

        showTypingIndicator() {
            const messagesContainer = document.querySelector('.messages-container');
            if (messagesContainer) {
                this.typingIndicator = this.createTypingIndicator();
                messagesContainer.appendChild(this.typingIndicator);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            }
        },

        hideTypingIndicator() {
            if (this.typingIndicator) {
                this.typingIndicator.remove();
                this.typingIndicator = null;
            }
        },

        createLoadingOverlay(container) {
            const overlay = document.createElement('div');
            overlay.className = 'loading-overlay';

            const content = document.createElement('div');
            content.innerHTML = `
                <div class="loading-spinner large"></div>
                <div style="color: white; margin-top: 16px;">Loading...</div>
            `;

            overlay.appendChild(content);
            container.style.position = 'relative';
            container.appendChild(overlay);

            setTimeout(() => overlay.classList.add('active'), 10);

            return overlay;
        },

        removeLoadingOverlay(overlay) {
            if (overlay) {
                overlay.classList.remove('active');
                setTimeout(() => overlay.remove(), 300);
            }
        },

        setupOperationLoaders() {
            // Chat loading
            this.app.events.subscribe('chatLoading', () => {
                const chatArea = document.getElementById('chatArea');
                if (chatArea) {
                    chatArea.innerHTML = '';
                    for (let i = 0; i < 3; i++) {
                        this.showSkeleton(chatArea, 'message');
                    }
                }
            });

            this.app.events.subscribe('chatLoaded', () => {
                const skeletons = document.querySelectorAll('.skeleton-message');
                skeletons.forEach(s => this.removeSkeleton(s));
            });

            // Message sending
            this.app.events.subscribe('messageSending', () => {
                this.showTypingIndicator();
                this.showProgress(30);
            });

            this.app.events.subscribe('messageReceiving', () => {
                this.showProgress(60);
            });

            this.app.events.subscribe('messageReceived', () => {
                this.hideTypingIndicator();
                this.hideProgress();
            });

            // API requests
            this.app.events.subscribe('apiRequestStart', (data) => {
                this.activeLoaders.add(data.id);
                if (this.activeLoaders.size === 1) {
                    this.showProgress(10);
                }
            });

            this.app.events.subscribe('apiRequestEnd', (data) => {
                this.activeLoaders.delete(data.id);
                if (this.activeLoaders.size === 0) {
                    this.hideProgress();
                }
            });
        },

        enhanceButtons() {
            // Add loading state to buttons
            document.addEventListener('click', (e) => {
                if (e.target.matches('button[data-loading]')) {
                    this.setButtonLoading(e.target, true);
                }
            });
        },

        setButtonLoading(button, loading) {
            if (loading) {
                button.disabled = true;
                button.dataset.originalText = button.textContent;
                button.innerHTML = '';
                button.appendChild(this.createLoadingSpinner());
            } else {
                button.disabled = false;
                button.textContent = button.dataset.originalText || button.textContent;
                delete button.dataset.originalText;
            }
        },

        interceptAPIRequests() {
            const api = this.app.getModule('services/api');
            if (!api) return;

            // Wrap API methods to show loading
            const originalSendMessage = api.sendMessage;
            api.sendMessage = async (...args) => {
                const requestId = Date.now();
                this.app.events.publish('apiRequestStart', { id: requestId });

                try {
                    const result = await originalSendMessage.apply(api, args);
                    return result;
                } finally {
                    this.app.events.publish('apiRequestEnd', { id: requestId });
                }
            };
        },

        // Utility function for lazy loading images
        lazyLoadImage(img) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        const src = img.dataset.src;

                        if (src) {
                            // Show skeleton while loading
                            img.classList.add('skeleton');

                            const tempImg = new Image();
                            tempImg.onload = () => {
                                img.src = src;
                                img.classList.remove('skeleton');
                                img.classList.add('fade-in');
                            };
                            tempImg.src = src;
                        }

                        observer.unobserve(img);
                    }
                });
            });

            observer.observe(img);
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/loading', loading);
    }
})();