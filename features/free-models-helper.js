// Free Models Helper Module
// Guides users to get free AI models (Ollama installation)

(function() {
    const freeModelsHelper = {
        name: 'features/free-models-helper',

        init(app) {
            console.log('[Free Models] Initializing helper module');
            this.app = app;
            this.setupEventHandlers();
            return this;
        },

        setupEventHandlers() {
            const installBtn = document.getElementById('installOllamaBtn');
            if (installBtn) {
                installBtn.onclick = () => this.showInstallGuide();
            }
        },

        showInstallGuide() {
            const notifications = this.app.getModule('ui/notifications');

            // Create modal with installation instructions
            const modal = document.createElement('div');
            modal.className = 'free-models-modal';
            modal.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                backdrop-filter: blur(5px);
            `;

            const content = document.createElement('div');
            content.style.cssText = `
                background: var(--bg-secondary);
                border: 1px solid var(--border-color);
                border-radius: 12px;
                padding: 30px;
                max-width: 600px;
                max-height: 80vh;
                overflow-y: auto;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            `;

            content.innerHTML = `
                <h2 style="margin: 0 0 20px 0; color: var(--text-primary); font-size: 24px;">
                    🆓 Get FREE AI Models with Ollama
                </h2>

                <div style="color: var(--text-secondary); line-height: 1.8; font-size: 14px;">
                    <p style="margin-bottom: 15px;">
                        <strong style="color: var(--text-primary);">Ollama runs AI models completely FREE on your computer!</strong>
                        No API keys, no subscriptions, unlimited usage.
                    </p>

                    <h3 style="color: var(--text-primary); margin: 20px 0 10px 0; font-size: 18px;">
                        📥 Step 1: Install Ollama
                    </h3>
                    <ol style="margin-left: 20px; margin-bottom: 15px;">
                        <li style="margin-bottom: 8px;">
                            Download Ollama from:
                            <a href="https://ollama.ai/download" target="_blank" style="color: var(--accent-primary);">
                                https://ollama.ai/download
                            </a>
                        </li>
                        <li style="margin-bottom: 8px;">Run the installer</li>
                        <li style="margin-bottom: 8px;">Ollama will start automatically (runs at http://localhost:11434)</li>
                    </ol>

                    <h3 style="color: var(--text-primary); margin: 20px 0 10px 0; font-size: 18px;">
                        ⬇️ Step 2: Download Models
                    </h3>
                    <p style="margin-bottom: 10px;">Open terminal/command prompt and run:</p>
                    <div style="background: #1a1a1a; padding: 15px; border-radius: 6px; margin-bottom: 15px; font-family: monospace; font-size: 13px;">
                        <div style="margin-bottom: 8px; color: #4ade80;">
                            <span style="color: #888;"># Fastest - Great for testing (47MB)</span><br>
                            ollama pull tinyllama
                        </div>
                        <div style="margin-bottom: 8px; color: #60a5fa;">
                            <span style="color: #888;"># Balanced - Good quality (1.4GB)</span><br>
                            ollama pull gemma2:2b
                        </div>
                        <div style="margin-bottom: 8px; color: #a78bfa;">
                            <span style="color: #888;"># Quality - Better responses (3.8GB)</span><br>
                            ollama pull llama2
                        </div>
                        <div style="color: #f472b6;">
                            <span style="color: #888;"># Advanced - Best quality (4.1GB)</span><br>
                            ollama pull mistral
                        </div>
                    </div>

                    <h3 style="color: var(--text-primary); margin: 20px 0 10px 0; font-size: 18px;">
                        ✅ Step 3: Start Using
                    </h3>
                    <ol style="margin-left: 20px; margin-bottom: 15px;">
                        <li style="margin-bottom: 8px;">Ollama should be running automatically</li>
                        <li style="margin-bottom: 8px;">Select any <strong>"🆓 FREE - Ollama"</strong> model from the dropdown</li>
                        <li style="margin-bottom: 8px;">Start chatting - completely free!</li>
                    </ol>

                    <div style="background: rgba(255, 255, 255, 0.05); padding: 15px; border-radius: 6px; margin-top: 20px; border-left: 3px solid var(--accent-primary);">
                        <strong style="color: var(--text-primary);">💡 Benefits:</strong><br>
                        ✓ Completely FREE - no costs<br>
                        ✓ 100% Private - data stays on your computer<br>
                        ✓ Works Offline - no internet needed after download<br>
                        ✓ Unlimited - use as much as you want
                    </div>

                    <div style="background: rgba(255, 200, 0, 0.1); padding: 15px; border-radius: 6px; margin-top: 15px; border-left: 3px solid #ffc800;">
                        <strong style="color: var(--text-primary);">⚠️ Requirements:</strong><br>
                        • 8GB RAM minimum (16GB recommended)<br>
                        • 5-10GB disk space for models<br>
                        • GPU recommended but not required
                    </div>
                </div>

                <div style="display: flex; gap: 10px; margin-top: 25px; justify-content: flex-end;">
                    <button id="openOllamaWebsite" class="btn-primary" style="padding: 10px 20px; background: linear-gradient(135deg, #3a3a3a, #2a2a2a); border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-weight: 600;">
                        🌐 Open Ollama Website
                    </button>
                    <button id="closeFreeModelsModal" class="btn-secondary" style="padding: 10px 20px; background: transparent; border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer;">
                        Close
                    </button>
                </div>
            `;

            modal.appendChild(content);
            document.body.appendChild(modal);

            // Event handlers
            const closeBtn = content.querySelector('#closeFreeModelsModal');
            const openWebsiteBtn = content.querySelector('#openOllamaWebsite');

            closeBtn.onclick = () => {
                modal.remove();
            };

            openWebsiteBtn.onclick = () => {
                window.open('https://ollama.ai/download', '_blank');
            };

            modal.onclick = (e) => {
                if (e.target === modal) {
                    modal.remove();
                }
            };

            // Show notification
            if (notifications) {
                notifications.showInfo('Follow the guide to install FREE AI models!');
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('features/free-models-helper', freeModelsHelper);
    }
})();
