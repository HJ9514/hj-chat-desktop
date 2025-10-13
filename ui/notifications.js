// Notifications UI Module
// Handles toast notifications and status messages

(function() {
    const notifications = {
        name: 'ui/notifications',

        init(app) {
            console.log('[Notifications] Initializing notifications module');
            this.app = app;
            this.createContainer();
            return this;
        },

        createContainer() {
            // Check if container already exists
            if (document.getElementById('notification-container')) return;

            // Create notification container
            const container = document.createElement('div');
            container.id = 'notification-container';
            container.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 3000;
                display: flex;
                flex-direction: column-reverse;
                gap: 10px;
                pointer-events: none;
            `;
            document.body.appendChild(container);
            this.container = container;
        },

        show(message, type = 'info', duration = null) {
            if (!duration) {
                duration = this.app.config.get('ui.notificationDuration') || 3000;
            }
            if (!this.container) this.createContainer();

            const notification = document.createElement('div');
            notification.className = `notification notification-${type}`;

            // Apply styles
            const colors = {
                success: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                error: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                info: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
            };

            notification.style.cssText = `
                background: ${colors[type] || colors.info};
                color: white;
                padding: 12px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                font-size: 14px;
                font-weight: 500;
                max-width: 350px;
                pointer-events: auto;
                cursor: pointer;
                animation: slideIn 0.3s ease-out;
                transition: all 0.3s;
            `;

            // Add icon
            const icons = {
                success: '✅',
                error: '❌',
                warning: '⚠️',
                info: 'ℹ️'
            };

            notification.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 18px;">${icons[type] || icons.info}</span>
                    <span>${this.escapeHtml(message)}</span>
                </div>
            `;

            // Click to dismiss
            notification.onclick = () => this.dismiss(notification);

            // Add to container
            this.container.appendChild(notification);

            // Auto dismiss
            if (duration > 0) {
                setTimeout(() => this.dismiss(notification), duration);
            }

            return notification;
        },

        dismiss(notification) {
            if (!notification) return;

            notification.style.animation = 'slideOut 0.3s ease-in';
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';

            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        },

        showSuccess(message, duration) {
            return this.show(message, 'success', duration);
        },

        showError(message, duration = null) {
            if (!duration) {
                duration = this.app.config.get('ui.errorNotificationDuration') || 5000;
            }
            return this.show(message, 'error', duration);
        },

        showWarning(message, duration) {
            return this.show(message, 'warning', duration);
        },

        showInfo(message, duration) {
            return this.show(message, 'info', duration);
        },

        showLoading(message = 'Loading...') {
            const notification = this.show(message, 'info', 0);

            // Add loading spinner
            const spinner = document.createElement('div');
            spinner.style.cssText = `
                width: 16px;
                height: 16px;
                border: 2px solid rgba(255, 255, 255, 0.3);
                border-top-color: white;
                border-radius: 50%;
                animation: spin 1s linear infinite;
                margin-left: 10px;
            `;

            notification.firstElementChild.appendChild(spinner);
            return notification;
        },

        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        clearAll() {
            if (this.container) {
                while (this.container.firstChild) {
                    this.dismiss(this.container.firstChild);
                }
            }
        }
    };

    // Add animations to document
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    opacity: 0;
                    transform: translateX(100%);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }

            @keyframes slideOut {
                from {
                    opacity: 1;
                    transform: translateX(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(100%);
                }
            }

            @keyframes spin {
                to {
                    transform: rotate(360deg);
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('ui/notifications', notifications);
    }
})();