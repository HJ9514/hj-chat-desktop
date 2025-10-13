/**
 * Rate Limiter Module
 * Enforces API rate limits for different AI providers
 */

const CONSTANTS = require('../config/constants');
const logger = require('./logger');

class RateLimiter {
    constructor() {
        this.name = 'utils/rate-limiter';
        this.requests = new Map(); // Map of provider -> array of timestamps
        this.limits = CONSTANTS.RATE_LIMITS;
    }

    init(app) {
        logger.info('rate-limiter', 'Initializing rate limiter');
        this.app = app;

        // Clean up old request timestamps every minute
        this.cleanupInterval = setInterval(() => {
            this.cleanup();
        }, 60000);

        logger.info('rate-limiter', 'Rate limiter initialized', {
            limits: this.limits
        });

        return this;
    }

    /**
     * Check if a request can be made to a provider
     * @param {string} providerId - Provider identifier (ollama, openai, anthropic, gemini)
     * @throws {Error} If rate limit exceeded
     */
    async checkLimit(providerId) {
        const limit = this.limits[providerId.toUpperCase()];

        if (!limit) {
            logger.warn('rate-limiter', `No rate limit configured for provider: ${providerId}`);
            return; // No limit configured, allow request
        }

        const now = Date.now();
        const windowStart = now - limit.windowMs;

        // Get or initialize request history for this provider
        if (!this.requests.has(providerId)) {
            this.requests.set(providerId, []);
        }

        const requestHistory = this.requests.get(providerId);

        // Remove requests outside the current window
        const recentRequests = requestHistory.filter(timestamp => timestamp > windowStart);
        this.requests.set(providerId, recentRequests);

        // Check if limit exceeded
        if (recentRequests.length >= limit.requests) {
            const oldestRequest = recentRequests[0];
            const retryAfter = Math.ceil((oldestRequest + limit.windowMs - now) / 1000);

            logger.warn('rate-limiter', `Rate limit exceeded for ${providerId}`, {
                current: recentRequests.length,
                limit: limit.requests,
                retryAfter
            });

            throw new Error(
                `Rate limit exceeded for ${providerId}. ` +
                `Maximum ${limit.requests} requests per minute. ` +
                `Retry after ${retryAfter} seconds.`
            );
        }

        // Add current request to history
        recentRequests.push(now);
        this.requests.set(providerId, recentRequests);

        logger.debug('rate-limiter', `Request allowed for ${providerId}`, {
            current: recentRequests.length,
            limit: limit.requests
        });
    }

    /**
     * Get current usage stats for a provider
     * @param {string} providerId - Provider identifier
     * @returns {Object} Stats object with current usage and limits
     */
    getProviderStats(providerId) {
        const limit = this.limits[providerId.toUpperCase()];

        if (!limit) {
            return {
                current: 0,
                limit: 0,
                windowMs: 0,
                provider: providerId
            };
        }

        const now = Date.now();
        const windowStart = now - limit.windowMs;
        const requestHistory = this.requests.get(providerId) || [];
        const recentRequests = requestHistory.filter(timestamp => timestamp > windowStart);

        return {
            current: recentRequests.length,
            limit: limit.requests,
            windowMs: limit.windowMs,
            provider: providerId,
            resetIn: recentRequests.length > 0
                ? Math.ceil((recentRequests[0] + limit.windowMs - now) / 1000)
                : 0
        };
    }

    /**
     * Get stats for all providers
     * @returns {Object} Map of provider -> stats
     */
    getAllStats() {
        const stats = {};

        for (const provider of Object.keys(this.limits)) {
            stats[provider.toLowerCase()] = this.getProviderStats(provider.toLowerCase());
        }

        return stats;
    }

    /**
     * Reset rate limit for a specific provider
     * @param {string} providerId - Provider identifier
     */
    reset(providerId) {
        this.requests.delete(providerId);
        logger.info('rate-limiter', `Reset rate limit for ${providerId}`);
    }

    /**
     * Reset all rate limits
     */
    resetAll() {
        this.requests.clear();
        logger.info('rate-limiter', 'Reset all rate limits');
    }

    /**
     * Clean up old request timestamps
     */
    cleanup() {
        const now = Date.now();
        let cleaned = 0;

        for (const [providerId, requestHistory] of this.requests.entries()) {
            const limit = this.limits[providerId.toUpperCase()];
            if (!limit) continue;

            const windowStart = now - limit.windowMs;
            const recentRequests = requestHistory.filter(timestamp => timestamp > windowStart);

            cleaned += requestHistory.length - recentRequests.length;

            if (recentRequests.length === 0) {
                this.requests.delete(providerId);
            } else {
                this.requests.set(providerId, recentRequests);
            }
        }

        if (cleaned > 0) {
            logger.debug('rate-limiter', `Cleaned up ${cleaned} old request timestamps`);
        }
    }

    /**
     * Cleanup on module shutdown
     */
    destroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
        logger.info('rate-limiter', 'Rate limiter cleanup completed');
    }
}

module.exports = new RateLimiter();
