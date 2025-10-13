/**
 * Request Deduplicator
 * Prevents duplicate API requests from being sent simultaneously
 */

const logger = require('./logger');
const crypto = require('crypto');

class RequestDeduplicator {
    constructor() {
        this.name = 'utils/request-deduplicator';
        this.pendingRequests = new Map(); // Map of request hash -> Promise
        this.requestCache = new Map(); // Map of request hash -> {result, timestamp}
        this.cacheTimeout = 5000; // 5 seconds
    }

    init(app) {
        logger.info('request-deduplicator', 'Initializing request deduplicator');
        this.app = app;

        // Clean up expired cache entries every minute
        this.cleanupInterval = setInterval(() => {
            this.cleanupCache();
        }, 60000);

        logger.info('request-deduplicator', 'Request deduplicator initialized');
        return this;
    }

    /**
     * Generate a hash for a request to identify duplicates
     * @param {string} provider - AI provider ID
     * @param {string} model - Model name
     * @param {string} message - Message content
     * @param {Object} options - Request options
     * @returns {string} Request hash
     */
    generateRequestHash(provider, model, message, options = {}) {
        const requestData = {
            provider,
            model,
            message,
            temperature: options.temperature,
            max_tokens: options.max_tokens
        };

        const hash = crypto
            .createHash('sha256')
            .update(JSON.stringify(requestData))
            .digest('hex');

        return hash;
    }

    /**
     * Deduplicate a request - returns existing pending request or creates new one
     * @param {string} provider - AI provider ID
     * @param {string} model - Model name
     * @param {string} message - Message content
     * @param {Object} options - Request options
     * @param {Function} requestFn - Function that executes the actual request
     * @returns {Promise} Request result
     */
    async deduplicate(provider, model, message, options, requestFn) {
        const requestHash = this.generateRequestHash(provider, model, message, options);

        // Check if we have a recent cached result
        if (this.requestCache.has(requestHash)) {
            const cached = this.requestCache.get(requestHash);
            const age = Date.now() - cached.timestamp;

            if (age < this.cacheTimeout) {
                logger.debug('request-deduplicator', 'Returning cached result', {
                    provider,
                    model,
                    age: `${age}ms`
                });

                return {
                    ...cached.result,
                    fromCache: true
                };
            } else {
                // Cache expired, remove it
                this.requestCache.delete(requestHash);
            }
        }

        // Check if there's already a pending request with the same parameters
        if (this.pendingRequests.has(requestHash)) {
            logger.info('request-deduplicator', 'Duplicate request detected - awaiting existing request', {
                provider,
                model,
                messagePreview: message.substring(0, 50) + '...'
            });

            // Return the existing pending promise
            return this.pendingRequests.get(requestHash);
        }

        // Create new request
        logger.debug('request-deduplicator', 'Creating new request', {
            provider,
            model,
            hash: requestHash.substring(0, 8)
        });

        const requestPromise = this.executeRequest(requestHash, requestFn);
        this.pendingRequests.set(requestHash, requestPromise);

        return requestPromise;
    }

    /**
     * Execute a request and handle cleanup
     * @param {string} requestHash - Request hash
     * @param {Function} requestFn - Function that executes the actual request
     * @returns {Promise} Request result
     */
    async executeRequest(requestHash, requestFn) {
        try {
            const result = await requestFn();

            // Cache the result
            this.requestCache.set(requestHash, {
                result,
                timestamp: Date.now()
            });

            logger.debug('request-deduplicator', 'Request completed successfully', {
                hash: requestHash.substring(0, 8)
            });

            return result;
        } catch (error) {
            logger.error('request-deduplicator', 'Request failed', {
                hash: requestHash.substring(0, 8),
                error: error.message
            });

            throw error;
        } finally {
            // Remove from pending requests
            this.pendingRequests.delete(requestHash);
        }
    }

    /**
     * Clear cache for a specific request
     * @param {string} provider - AI provider ID
     * @param {string} model - Model name
     * @param {string} message - Message content
     * @param {Object} options - Request options
     */
    clearCache(provider, model, message, options) {
        const requestHash = this.generateRequestHash(provider, model, message, options);
        this.requestCache.delete(requestHash);
        logger.debug('request-deduplicator', 'Cleared cache for request', {
            hash: requestHash.substring(0, 8)
        });
    }

    /**
     * Clear all cached requests
     */
    clearAllCache() {
        const size = this.requestCache.size;
        this.requestCache.clear();
        logger.info('request-deduplicator', `Cleared ${size} cached requests`);
    }

    /**
     * Clean up expired cache entries
     */
    cleanupCache() {
        const now = Date.now();
        let cleaned = 0;

        for (const [hash, cached] of this.requestCache.entries()) {
            const age = now - cached.timestamp;

            if (age > this.cacheTimeout) {
                this.requestCache.delete(hash);
                cleaned++;
            }
        }

        if (cleaned > 0) {
            logger.debug('request-deduplicator', `Cleaned up ${cleaned} expired cache entries`);
        }
    }

    /**
     * Get statistics about pending requests and cache
     * @returns {Object} Stats object
     */
    getStats() {
        return {
            pendingRequests: this.pendingRequests.size,
            cachedRequests: this.requestCache.size,
            cacheTimeout: this.cacheTimeout
        };
    }

    /**
     * Cleanup on module shutdown
     */
    destroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }

        this.pendingRequests.clear();
        this.requestCache.clear();

        logger.info('request-deduplicator', 'Request deduplicator cleanup completed');
    }
}

module.exports = new RequestDeduplicator();
