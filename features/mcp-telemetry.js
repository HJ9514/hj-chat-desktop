// MCP Telemetry Module - Health Monitoring for MCP Servers
(function() {
    const mcpTelemetry = {
        name: 'features/mcp-telemetry',
        metrics: new Map(),
        healthChecks: new Map(),
        intervalId: null,
        config: {
            checkInterval: 30000,  // 30 seconds
            retentionPeriod: 3600000,  // 1 hour
            alertThresholds: {
                errorRate: 0.1,  // 10% error rate
                latency: 5000,    // 5 seconds
                failedChecks: 3   // 3 consecutive failures
            }
        },

        init(app) {
            console.log('[MCP-Telemetry] Initializing telemetry system');
            this.app = app;
            this.events = app.getModule('events');
            this.storage = app.getModule('storage');

            // Load saved metrics
            this.loadMetrics();

            // Start health monitoring
            this.startHealthMonitoring();

            // Subscribe to MCP events
            this.subscribeToEvents();

            // Add telemetry UI
            this.setupTelemetryUI();

            return this;
        },

        loadMetrics() {
            try {
                const saved = this.storage?.get('mcp_telemetry_metrics');
                if (saved) {
                    this.metrics = new Map(JSON.parse(saved));
                    this.cleanOldMetrics();
                }
            } catch (error) {
                console.error('[MCP-Telemetry] Error loading metrics:', error);
            }
        },

        saveMetrics() {
            try {
                const metricsArray = Array.from(this.metrics.entries());
                this.storage?.set('mcp_telemetry_metrics', JSON.stringify(metricsArray));
            } catch (error) {
                console.error('[MCP-Telemetry] Error saving metrics:', error);
            }
        },

        cleanOldMetrics() {
            const now = Date.now();
            const cutoff = now - this.config.retentionPeriod;

            this.metrics.forEach((serverMetrics, serverId) => {
                // Clean old events
                if (serverMetrics.events) {
                    serverMetrics.events = serverMetrics.events.filter(
                        event => event.timestamp > cutoff
                    );
                }

                // Clean old health checks
                if (serverMetrics.healthChecks) {
                    serverMetrics.healthChecks = serverMetrics.healthChecks.filter(
                        check => check.timestamp > cutoff
                    );
                }
            });
        },

        subscribeToEvents() {
            // Subscribe to MCP connection events
            this.events?.subscribe('mcp:connected', (data) => {
                this.recordEvent(data.serverId, 'connected', { success: true });
            });

            this.events?.subscribe('mcp:disconnected', (data) => {
                this.recordEvent(data.serverId, 'disconnected', { reason: data.reason });
            });

            this.events?.subscribe('mcp:error', (data) => {
                this.recordEvent(data.serverId, 'error', { error: data.error });
            });

            this.events?.subscribe('mcp:request', (data) => {
                this.startRequest(data.serverId, data.requestId);
            });

            this.events?.subscribe('mcp:response', (data) => {
                this.completeRequest(data.serverId, data.requestId, data.success);
            });
        },

        recordEvent(serverId, eventType, data = {}) {
            if (!this.metrics.has(serverId)) {
                this.metrics.set(serverId, {
                    events: [],
                    healthChecks: [],
                    stats: {
                        totalRequests: 0,
                        successfulRequests: 0,
                        failedRequests: 0,
                        averageLatency: 0,
                        uptime: 0,
                        lastSeen: Date.now()
                    }
                });
            }

            const serverMetrics = this.metrics.get(serverId);
            serverMetrics.events.push({
                type: eventType,
                timestamp: Date.now(),
                data: data
            });

            // Update stats
            serverMetrics.stats.lastSeen = Date.now();

            // Limit events array size
            if (serverMetrics.events.length > 1000) {
                serverMetrics.events = serverMetrics.events.slice(-500);
            }

            this.saveMetrics();
            this.checkAlerts(serverId);
        },

        startRequest(serverId, requestId) {
            const serverMetrics = this.metrics.get(serverId);
            if (!serverMetrics) return;

            if (!serverMetrics.pendingRequests) {
                serverMetrics.pendingRequests = new Map();
            }

            serverMetrics.pendingRequests.set(requestId, {
                startTime: Date.now()
            });

            serverMetrics.stats.totalRequests++;
        },

        completeRequest(serverId, requestId, success) {
            const serverMetrics = this.metrics.get(serverId);
            if (!serverMetrics || !serverMetrics.pendingRequests) return;

            const request = serverMetrics.pendingRequests.get(requestId);
            if (!request) return;

            const latency = Date.now() - request.startTime;
            serverMetrics.pendingRequests.delete(requestId);

            // Update stats
            if (success) {
                serverMetrics.stats.successfulRequests++;
            } else {
                serverMetrics.stats.failedRequests++;
            }

            // Update average latency
            const totalRequests = serverMetrics.stats.successfulRequests;
            if (totalRequests > 0) {
                serverMetrics.stats.averageLatency =
                    (serverMetrics.stats.averageLatency * (totalRequests - 1) + latency) / totalRequests;
            }

            this.recordEvent(serverId, 'request_complete', {
                latency,
                success,
                requestId
            });
        },

        startHealthMonitoring() {
            // Clear existing interval
            if (this.intervalId) {
                clearInterval(this.intervalId);
            }

            // Start periodic health checks
            this.intervalId = setInterval(() => {
                this.performHealthChecks();
            }, this.config.checkInterval);

            // Perform initial check
            this.performHealthChecks();
        },

        async performHealthChecks() {
            console.log('[MCP-Telemetry] Performing health checks');

            // Get list of connected servers from MCP client
            const mcpClient = this.app.getModule('features/mcp-client');
            if (!mcpClient) return;

            const connectedServers = mcpClient.getConnectedServers();

            for (const serverId of connectedServers) {
                await this.checkServerHealth(serverId);
            }

            // Update UI
            this.updateTelemetryDisplay();
        },

        async checkServerHealth(serverId) {
            const startTime = Date.now();
            let healthy = false;
            let error = null;

            try {
                // Send ping to server
                const mcpClient = this.app.getModule('features/mcp-client');
                const response = await mcpClient.sendToServer(serverId, {
                    type: 'ping',
                    timestamp: startTime
                });

                healthy = response === true;
                if (!healthy) {
                    error = 'No response to ping';
                }
            } catch (err) {
                healthy = false;
                error = err.message;
            }

            const latency = Date.now() - startTime;

            // Record health check
            if (!this.healthChecks.has(serverId)) {
                this.healthChecks.set(serverId, []);
            }

            const checks = this.healthChecks.get(serverId);
            checks.push({
                timestamp: Date.now(),
                healthy,
                latency,
                error
            });

            // Keep only recent checks
            if (checks.length > 100) {
                checks.shift();
            }

            // Update metrics
            this.recordEvent(serverId, 'health_check', {
                healthy,
                latency,
                error
            });

            // Check for consecutive failures
            const recentChecks = checks.slice(-this.config.alertThresholds.failedChecks);
            const allFailed = recentChecks.length >= this.config.alertThresholds.failedChecks &&
                            recentChecks.every(check => !check.healthy);

            if (allFailed) {
                this.raiseAlert(serverId, 'health_check_failed', {
                    consecutiveFailures: this.config.alertThresholds.failedChecks,
                    lastError: error
                });
            }
        },

        checkAlerts(serverId) {
            const serverMetrics = this.metrics.get(serverId);
            if (!serverMetrics) return;

            const stats = serverMetrics.stats;

            // Check error rate
            if (stats.totalRequests > 10) {
                const errorRate = stats.failedRequests / stats.totalRequests;
                if (errorRate > this.config.alertThresholds.errorRate) {
                    this.raiseAlert(serverId, 'high_error_rate', {
                        errorRate: (errorRate * 100).toFixed(2) + '%',
                        threshold: (this.config.alertThresholds.errorRate * 100) + '%'
                    });
                }
            }

            // Check latency
            if (stats.averageLatency > this.config.alertThresholds.latency) {
                this.raiseAlert(serverId, 'high_latency', {
                    averageLatency: stats.averageLatency.toFixed(0) + 'ms',
                    threshold: this.config.alertThresholds.latency + 'ms'
                });
            }
        },

        raiseAlert(serverId, alertType, details) {
            console.warn(`[MCP-Telemetry] Alert for ${serverId}:`, alertType, details);

            // Show notification
            const notifications = this.app.getModule('ui/notifications');
            if (notifications) {
                let message = `MCP Server Alert: ${serverId}\n`;
                switch (alertType) {
                    case 'health_check_failed':
                        message += `Server failed ${details.consecutiveFailures} consecutive health checks`;
                        break;
                    case 'high_error_rate':
                        message += `High error rate: ${details.errorRate} (threshold: ${details.threshold})`;
                        break;
                    case 'high_latency':
                        message += `High latency: ${details.averageLatency} (threshold: ${details.threshold})`;
                        break;
                }
                notifications.show(message, 'warning');
            }

            // Emit event for other modules
            this.events?.publish('mcp:alert', {
                serverId,
                alertType,
                details,
                timestamp: Date.now()
            });
        },

        setupTelemetryUI() {
            // Add telemetry button to MCP panel
            const mcpPanel = document.querySelector('.mcp-panel');
            if (!mcpPanel) return;

            const telemetryBtn = document.createElement('button');
            telemetryBtn.id = 'mcp-telemetry-btn';
            telemetryBtn.className = 'btn-secondary';
            telemetryBtn.textContent = '📊 View Telemetry';
            telemetryBtn.onclick = () => this.showTelemetryModal();

            const content = mcpPanel.querySelector('.mcp-content');
            if (content) {
                content.appendChild(telemetryBtn);
            }
        },

        showTelemetryModal() {
            // Create modal
            const modal = document.createElement('div');
            modal.className = 'telemetry-modal';
            modal.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: var(--bg-primary);
                border: 1px solid var(--border-primary);
                border-radius: 12px;
                padding: 20px;
                max-width: 800px;
                max-height: 600px;
                overflow-y: auto;
                z-index: 10000;
                box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            `;

            // Create content
            const content = document.createElement('div');
            content.innerHTML = this.generateTelemetryHTML();
            modal.appendChild(content);

            // Add close button
            const closeBtn = document.createElement('button');
            closeBtn.textContent = '✕';
            closeBtn.style.cssText = `
                position: absolute;
                top: 10px;
                right: 10px;
                background: transparent;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: var(--text-secondary);
            `;
            closeBtn.onclick = () => {
                modal.remove();
                if (this.telemetryUpdateInterval) {
                    clearInterval(this.telemetryUpdateInterval);
                }
            };
            modal.appendChild(closeBtn);

            // Add to document
            document.body.appendChild(modal);

            // Auto-update telemetry display
            this.telemetryUpdateInterval = setInterval(() => {
                this.updateTelemetryDisplay(content);
            }, 5000);
        },

        // Sanitize HTML to prevent XSS
        escapeHTML(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        },

        generateTelemetryHTML() {
            let html = '<h2>📊 MCP Server Telemetry</h2>';

            if (this.metrics.size === 0) {
                html += '<p>No telemetry data available yet.</p>';
                return html;
            }

            html += '<div class="telemetry-servers">';

            this.metrics.forEach((serverMetrics, serverId) => {
                const stats = serverMetrics.stats;
                const healthChecks = this.healthChecks.get(serverId) || [];
                const recentHealth = healthChecks.slice(-10);
                const healthRate = recentHealth.length > 0
                    ? (recentHealth.filter(c => c.healthy).length / recentHealth.length * 100).toFixed(1)
                    : 0;

                // SECURITY: Sanitize serverId to prevent XSS
                const safeServerId = this.escapeHTML(String(serverId));

                html += `
                    <div class="telemetry-server" style="margin: 20px 0; padding: 15px; background: var(--bg-secondary); border-radius: 8px;">
                        <h3>${safeServerId}</h3>
                        <div class="telemetry-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
                            <div>
                                <strong>Status:</strong>
                                <span style="color: ${stats.lastSeen > Date.now() - 60000 ? '#4CAF50' : '#F44336'}">
                                    ${stats.lastSeen > Date.now() - 60000 ? '🟢 Online' : '🔴 Offline'}
                                </span>
                            </div>
                            <div><strong>Total Requests:</strong> ${stats.totalRequests}</div>
                            <div><strong>Success Rate:</strong> ${stats.totalRequests > 0 ? ((stats.successfulRequests / stats.totalRequests * 100).toFixed(1)) : 0}%</div>
                            <div><strong>Avg Latency:</strong> ${stats.averageLatency.toFixed(0)}ms</div>
                            <div><strong>Health Score:</strong> ${healthRate}%</div>
                            <div><strong>Last Seen:</strong> ${new Date(stats.lastSeen).toLocaleTimeString()}</div>
                        </div>

                        <div class="telemetry-events" style="margin-top: 10px;">
                            <h4>Recent Events:</h4>
                            <div style="max-height: 100px; overflow-y: auto; font-size: 12px; background: var(--bg-tertiary); padding: 5px; border-radius: 4px;">
                                ${serverMetrics.events.slice(-5).reverse().map(event =>
                                    `<div>${new Date(event.timestamp).toLocaleTimeString()} - ${this.escapeHTML(String(event.type))}</div>`
                                ).join('')}
                            </div>
                        </div>
                    </div>
                `;
            });

            html += '</div>';
            return html;
        },

        updateTelemetryDisplay(container) {
            if (!container) {
                container = document.querySelector('.telemetry-modal div');
            }
            if (container) {
                container.innerHTML = this.generateTelemetryHTML();
            }
        },

        getServerMetrics(serverId) {
            return this.metrics.get(serverId) || null;
        },

        getAllMetrics() {
            return Array.from(this.metrics.entries()).map(([id, metrics]) => ({
                serverId: id,
                ...metrics
            }));
        },

        resetMetrics(serverId) {
            if (serverId) {
                this.metrics.delete(serverId);
                this.healthChecks.delete(serverId);
            } else {
                this.metrics.clear();
                this.healthChecks.clear();
            }
            this.saveMetrics();
        },

        cleanup() {
            if (this.intervalId) {
                clearInterval(this.intervalId);
                this.intervalId = null;
            }
            if (this.telemetryUpdateInterval) {
                clearInterval(this.telemetryUpdateInterval);
                this.telemetryUpdateInterval = null;
            }
            this.saveMetrics();
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/mcp-telemetry', mcpTelemetry);
    }
})();