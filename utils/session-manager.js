// Session Manager
// Handles session timeout and security

(function() {
    const sessionManager = {
        name: 'utils/session-manager',
        
        // Configuration
        config: {
            timeout: 30 * 60 * 1000, // 30 minutes default
            warningTime: 5 * 60 * 1000, // Warn 5 minutes before timeout
            checkInterval: 60 * 1000 // Check every minute
        },
        
        // State
        lastActivity: Date.now(),
        sessionId: null,
        timeoutTimer: null,
        warningTimer: null,
        checkTimer: null,
        isWarningShown: false,
        
        init(app) {
            console.log('[Session] Initializing session manager');
            this.app = app;
            this.storage = app.getModule('storage');
            this.events = app.getModule('events');
            
            this.startSession();
            this.setupActivityTracking();
            this.startSessionCheck();
            this.setupUnloadHandler();

            return this;
        },
        
        startSession() {
            // Generate session ID
            this.sessionId = this.generateSessionId();
            this.lastActivity = Date.now();
            
            // Store session info
            this.storeSessionInfo();
            
            // Set up timers
            this.resetTimers();
            
            console.log('[Session] New session started:', this.sessionId);
        },
        
        generateSessionId() {
            const array = new Uint8Array(16);
            crypto.getRandomValues(array);
            return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
        },
        
        setupActivityTracking() {
            // Track user activity
            const activityEvents = [
                'mousedown', 'mousemove', 'keypress', 'scroll', 
                'touchstart', 'click', 'focus'
            ];
            
            const updateActivity = this.throttle(() => {
                this.updateActivity();
            }, 1000);
            
            activityEvents.forEach(event => {
                document.addEventListener(event, updateActivity, { passive: true });
            });
            
            // Track API calls as activity
            this.events.subscribe('api:call', () => {
                this.updateActivity();
            });
        },
        
        updateActivity() {
            const now = Date.now();
            const timeSinceLastActivity = now - this.lastActivity;
            
            // Only update if significant time has passed
            if (timeSinceLastActivity > 1000) {
                this.lastActivity = now;
                this.isWarningShown = false;
                this.resetTimers();
                
                // Update stored session
                this.storeSessionInfo();
            }
        },
        
        resetTimers() {
            // Clear existing timers
            if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
            if (this.warningTimer) clearTimeout(this.warningTimer);
            
            // Set warning timer
            this.warningTimer = setTimeout(() => {
                this.showTimeoutWarning();
            }, this.config.timeout - this.config.warningTime);
            
            // Set timeout timer
            this.timeoutTimer = setTimeout(() => {
                this.handleTimeout();
            }, this.config.timeout);
        },
        
        showTimeoutWarning() {
            if (this.isWarningShown) return;
            
            this.isWarningShown = true;
            
            const notifications = this.app?.getModule?.('ui/notifications');
            if (notifications) {
                notifications.showWarning(
                    'Your session will expire in 5 minutes due to inactivity. ' +
                    'Any action will extend your session.'
                );
            }
            
            // Emit event for other modules to handle
            this.events.publish('session:warning');
        },
        
        handleTimeout() {
            console.log('[Session] Session timeout reached');
            
            // Clear sensitive data
            this.clearSensitiveData();
            
            // Show notification
            const notifications = this.app?.getModule?.('ui/notifications');
            if (notifications) {
                notifications.showError(
                    'Your session has expired due to inactivity. ' +
                    'Please refresh the page to continue.'
                );
            }
            
            // Emit timeout event
            this.events.publish('session:timeout');
            
            // Disable UI
            this.disableUI();
            
            // Clear session
            this.endSession();
        },
        
        clearSensitiveData() {
            // Clear any sensitive data from memory
            if (this.app.state) {
                // Clear attached files
                this.app.state.attachedFiles = [];
                
                // Clear current chat context
                if (this.app.state.currentChat) {
                    this.app.state.currentChat.context = [];
                }
            }
            
            // Clear form inputs
            const inputs = document.querySelectorAll('input[type="password"], input[type="text"], textarea');
            inputs.forEach(input => {
                if (input.type === 'password' || input.classList.contains('sensitive')) {
                    input.value = '';
                }
            });
        },
        
        disableUI() {
            // Add overlay to prevent interaction
            const overlay = document.createElement('div');
            overlay.id = 'session-timeout-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 99999;
            `;
            
            const message = document.createElement('div');
            message.style.cssText = `
                background: var(--bg-secondary);
                padding: 2rem;
                border-radius: 8px;
                text-align: center;
                color: var(--text-primary);
            `;
            
            // Create elements safely without innerHTML
            const h2 = document.createElement('h2');
            h2.textContent = 'Session Expired';
            
            const p = document.createElement('p');
            p.textContent = 'Your session has expired due to inactivity.';
            
            const refreshBtn = document.createElement('button');
            refreshBtn.textContent = 'Refresh Page';
            refreshBtn.style.cssText = `
                margin-top: 1rem;
                padding: 0.5rem 1rem;
                background: var(--accent-primary);
                color: var(--bg-primary);
                border: none;
                border-radius: 4px;
                cursor: pointer;
            `;
            refreshBtn.onclick = () => location.reload();
            
            message.appendChild(h2);
            message.appendChild(p);
            message.appendChild(refreshBtn);
            
            overlay.appendChild(message);
            document.body.appendChild(overlay);
            
            // Disable all inputs
            document.querySelectorAll('input, button, textarea, select').forEach(el => {
                el.disabled = true;
            });
        },
        
        startSessionCheck() {
            // Periodically check session validity
            this.checkTimer = setInterval(() => {
                this.checkSession();
            }, this.config.checkInterval);
        },
        
        checkSession() {
            const now = Date.now();
            const timeSinceActivity = now - this.lastActivity;
            
            // Check if session should timeout
            if (timeSinceActivity > this.config.timeout) {
                this.handleTimeout();
            }
            
            // Update session storage
            this.storeSessionInfo();
        },
        
        storeSessionInfo() {
            const sessionInfo = {
                id: this.sessionId,
                lastActivity: this.lastActivity,
                startTime: this.startTime || Date.now(),
                expiresAt: this.lastActivity + this.config.timeout
            };
            
            // Use sessionStorage for session data
            try {
                sessionStorage.setItem('hj_chat_session', JSON.stringify(sessionInfo));
            } catch (e) {
                console.warn('[Session] Failed to store session info:', e);
            }
        },
        
        endSession() {
            console.log('[Session] Ending session');
            
            // Clear timers
            if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
            if (this.warningTimer) clearTimeout(this.warningTimer);
            if (this.checkTimer) clearInterval(this.checkTimer);
            
            // Clear session storage
            try {
                sessionStorage.removeItem('hj_chat_session');
            } catch (e) {
                // Ignore
            }
            
            // Reset state
            this.sessionId = null;
            this.lastActivity = null;
        },
        
        extendSession() {
            console.log('[Session] Extending session');
            this.updateActivity();
        },
        
        getSessionInfo() {
            return {
                id: this.sessionId,
                lastActivity: this.lastActivity,
                timeRemaining: Math.max(0, this.config.timeout - (Date.now() - this.lastActivity)),
                isActive: !!this.sessionId
            };
        },
        
        setSessionTimeout(minutes) {
            this.config.timeout = minutes * 60 * 1000;
            this.config.warningTime = Math.min(5 * 60 * 1000, this.config.timeout / 6);
            this.resetTimers();
            console.log('[Session] Timeout updated to', minutes, 'minutes');
        },
        
        // Utility: throttle function calls
        throttle(func, wait) {
            let timeout;
            let lastCall = 0;
            
            return function(...args) {
                const now = Date.now();
                const remaining = wait - (now - lastCall);
                
                if (remaining <= 0) {
                    if (timeout) {
                        clearTimeout(timeout);
                        timeout = null;
                    }
                    lastCall = now;
                    func.apply(this, args);
                } else if (!timeout) {
                    timeout = setTimeout(() => {
                        lastCall = Date.now();
                        timeout = null;
                        func.apply(this, args);
                    }, remaining);
                }
            };
        },
        
        // Setup unload handler for cleanup on window/app close
        setupUnloadHandler() {
            window.addEventListener('beforeunload', () => {
                console.log('[Session] Window unloading - clearing sensitive data');
                this.clearAllSensitiveData();
            });
        },

        // Clear all sensitive data including MCP auth tokens
        clearAllSensitiveData() {
            // Clear regular sensitive data
            this.clearSensitiveData();

            // Clear MCP auth tokens from memory
            const mcpAuthLoader = this.app.getModule('features/mcp-auth-loader');
            if (mcpAuthLoader && mcpAuthLoader.authConfig) {
                mcpAuthLoader.authConfig.authToken = null;
                mcpAuthLoader.authConfig.sessionSecret = null;
            }

            const mcpSecure = this.app.getModule('features/mcp-secure');
            if (mcpSecure) {
                mcpSecure.authToken = null;
            }

            // Clear any MCP module tokens
            const mcpModule = this.app.getModule('features/mcp-enhanced');
            if (mcpModule) {
                mcpModule.authToken = null;
            }

            console.log('[Session] All sensitive data cleared from memory');
        },

        // Cleanup
        cleanup() {
            console.log('[Session] Cleaning up session manager');
            this.clearAllSensitiveData();
            this.endSession();
        }
    };
    
    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/session-manager', sessionManager);
    }
})();