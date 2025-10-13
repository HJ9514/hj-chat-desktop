// Performance Enhancement Module
// Adds debouncing, throttling, lazy loading, and caching

(function() {
    const performance = {
        name: 'enhancements/performance',
        helpers: null,

        init(app) {
            console.log('[Performance] Initializing performance enhancements');
            this.app = app;
            this.helpers = app.getModule('utils/helpers');
            this.setupOptimizations();
            this.addRequestAnimationFrame();
            this.enableLazyLoading();
            this.addCaching();
            return this;
        },

        setupOptimizations() {
            // Optimize scroll events
            const messagesContainer = document.querySelector('.messages-container');
            if (messagesContainer) {
                const handleScroll = this.helpers.throttle(() => {
                    // Save scroll position for recovery
                    sessionStorage.setItem('scrollPosition', messagesContainer.scrollTop);
                }, 100);

                messagesContainer.addEventListener('scroll', handleScroll, { passive: true });
            }

            // Optimize resize events
            const handleResize = this.helpers.debounce(() => {
                this.app.events.publish('windowResized', {
                    width: window.innerWidth,
                    height: window.innerHeight
                });
            }, 250);

            window.addEventListener('resize', handleResize, { passive: true });

            // Optimize input events
            const messageInput = document.getElementById('messageInput');
            if (messageInput) {
                const handleInput = this.helpers.debounce(() => {
                    // Auto-save draft
                    const draft = messageInput.value;
                    if (draft) {
                        sessionStorage.setItem('messageDraft', draft);
                    }
                }, 500);

                messageInput.addEventListener('input', handleInput);
            }

            // Use Intersection Observer for visibility detection
            this.setupIntersectionObserver();
        },

        setupIntersectionObserver() {
            const options = {
                root: null,
                rootMargin: '50px',
                threshold: 0.1
            };

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        // Mark message as read
                        entry.target.classList.add('message-read');

                        // Load any lazy content
                        const lazyImages = entry.target.querySelectorAll('img[data-src]');
                        lazyImages.forEach(img => {
                            img.src = img.dataset.src;
                            img.removeAttribute('data-src');
                        });
                    }
                });
            }, options);

            // Observe all messages
            const observeMessages = () => {
                const messages = document.querySelectorAll('.message');
                messages.forEach(message => observer.observe(message));
            };

            // Initial observation
            observeMessages();

            // Re-observe when new messages are added
            this.app.events.subscribe('messageAdded', () => {
                setTimeout(observeMessages, 100);
            });
        },

        addRequestAnimationFrame() {
            // Smooth animations using RAF
            let rafId = null;

            this.smoothScroll = (element, target, duration = 300) => {
                const start = element.scrollTop;
                const distance = target - start;
                const startTime = performance.now();

                const animation = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);

                    // Easing function
                    const ease = progress * (2 - progress);

                    element.scrollTop = start + distance * ease;

                    if (progress < 1) {
                        rafId = requestAnimationFrame(animation);
                    }
                };

                if (rafId) {
                    cancelAnimationFrame(rafId);
                }
                rafId = requestAnimationFrame(animation);
            };

            // Expose for other modules
            window.smoothScrollTo = this.smoothScroll;
        },

        enableLazyLoading() {
            // Lazy load chat history
            const loadChatsInBatches = (chats, batchSize = 10) => {
                let index = 0;

                const loadBatch = () => {
                    const batch = chats.slice(index, index + batchSize);
                    batch.forEach(chat => {
                        // Process chat
                        this.app.events.publish('chatLoaded', chat);
                    });

                    index += batchSize;

                    if (index < chats.length) {
                        requestIdleCallback(loadBatch);
                    }
                };

                loadBatch();
            };

            // Hook into chat loading
            const originalGetAllChats = this.app.getModule('ui/sidebar')?.getAllChats;
            if (originalGetAllChats) {
                this.app.getModule('ui/sidebar').getAllChats = function() {
                    const chats = originalGetAllChats.call(this);
                    if (chats.length > 20) {
                        // Load first 20 immediately, rest lazily
                        const immediate = chats.slice(0, 20);
                        const lazy = chats.slice(20);

                        requestIdleCallback(() => {
                            loadChatsInBatches(lazy);
                        });

                        return immediate;
                    }
                    return chats;
                };
            }
        },

        addCaching() {
            // Response cache for repeated queries
            this.responseCache = new Map();
            const maxCacheSize = 50;
            const cacheTime = 5 * 60 * 1000; // 5 minutes

            // Cache API responses
            const api = this.app.getModule('services/api');
            if (api) {
                const originalSendMessage = api.sendMessage;

                api.sendMessage = async function(message, model, conversationId) {
                    const cacheKey = `${model}:${message.substring(0, 100)}`;

                    // Check cache
                    const cached = performance.responseCache.get(cacheKey);
                    if (cached && Date.now() - cached.timestamp < cacheTime) {
                        console.log('[Performance] Using cached response');
                        return cached.response;
                    }

                    // Make request
                    const response = await originalSendMessage.call(this, message, model, conversationId);

                    // Cache response
                    performance.responseCache.set(cacheKey, {
                        response: response,
                        timestamp: Date.now()
                    });

                    // Limit cache size
                    if (performance.responseCache.size > maxCacheSize) {
                        const firstKey = performance.responseCache.keys().next().value;
                        performance.responseCache.delete(firstKey);
                    }

                    return response;
                };
            }

            // Preload common resources
            this.preloadResources();
        },

        preloadResources() {
            // Preload fonts
            if ('fonts' in document) {
                document.fonts.load('14px Inter');
                document.fonts.load('bold 14px Inter');
            }

            // Prefetch common API endpoints
            const prefetchUrls = [
                'http://localhost:11434/api/tags',
                'http://localhost:11434/api/ps'
            ];

            prefetchUrls.forEach(url => {
                const link = document.createElement('link');
                link.rel = 'prefetch';
                link.href = url;
                document.head.appendChild(link);
            });

            // Preconnect to API
            const preconnect = document.createElement('link');
            preconnect.rel = 'preconnect';
            preconnect.href = 'http://localhost:11434';
            document.head.appendChild(preconnect);
        },

        // Memory management
        cleanupOldMessages() {
            const messages = document.querySelectorAll('.message');
            const maxMessages = 100;

            if (messages.length > maxMessages) {
                // Keep only recent messages in DOM
                const toRemove = messages.length - maxMessages;
                for (let i = 0; i < toRemove; i++) {
                    messages[i].remove();
                }
                console.log(`[Performance] Cleaned up ${toRemove} old messages`);
            }
        },

        // Virtual scrolling for large lists
        enableVirtualScrolling(container, items, itemHeight = 50) {
            const visibleItems = Math.ceil(container.clientHeight / itemHeight);
            const totalHeight = items.length * itemHeight;

            // Create virtual container
            const virtualContainer = document.createElement('div');
            virtualContainer.style.height = `${totalHeight}px`;
            virtualContainer.style.position = 'relative';

            const renderItems = () => {
                const scrollTop = container.scrollTop;
                const startIndex = Math.floor(scrollTop / itemHeight);
                const endIndex = Math.min(startIndex + visibleItems + 1, items.length);

                // Clear current items safely
                while (virtualContainer.firstChild) {
                    virtualContainer.removeChild(virtualContainer.firstChild);
                }

                // Render visible items
                for (let i = startIndex; i < endIndex; i++) {
                    const item = items[i];
                    const element = this.createItemElement(item);
                    element.style.position = 'absolute';
                    element.style.top = `${i * itemHeight}px`;
                    virtualContainer.appendChild(element);
                }
            };

            container.addEventListener('scroll', this.helpers.throttle(renderItems, 16));
            container.appendChild(virtualContainer);
            renderItems();
        },

        createItemElement(item) {
            const div = document.createElement('div');
            div.className = 'virtual-item';
            div.textContent = item.title || item.content;
            return div;
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('enhancements/performance', performance);
    }
})();