// Storage Module
// Handles localStorage with compression and limits

(function() {
    const storage = {
        name: 'storage',
        prefix: 'hj_chat_',

        init(app) {
            console.log('[Storage] Initializing storage system');
            this.app = app;
            this.config = app.config.storage;
            this.checkStorageAvailable();
            this.initializeEncryption();
            
            // Initialize batch processing
            this.batchQueue = [];
            this.batchTimeout = null;
            this.batchInProgress = false;
            this.BATCH_SIZE = 10;
            this.BATCH_DELAY = 50; // 50ms debounce
            
            // Performance optimization cache
            this.cache = new Map();
            this.CACHE_SIZE = 100;
            this.CACHE_TTL = 5 * 60 * 1000; // 5 minutes
            
            // Provide backward compatibility
            this.setupBackwardCompatibility();
            
            // Start periodic cleanup
            this.setupPeriodicCleanup();
            
            return this;
        },
        
        setupBackwardCompatibility() {
            // Make get/set work synchronously for non-encrypted data
            // Store original async methods
            this._getAsync = this.get;
            this._setAsync = this.set;
            
            // Override get to work both sync and async
            this.get = (key, defaultValue = null) => {
                // First try sync method for backward compatibility
                const syncResult = this.getSync(key, defaultValue);
                
                // If encrypted data detected, return a promise
                const item = localStorage.getItem(this.prefix + key);
                if (item) {
                    try {
                        const data = JSON.parse(item);
                        if (data.encrypted) {
                            // Return promise for encrypted data
                            return this._getAsync(key, defaultValue);
                        }
                    } catch (e) {
                        // Not JSON, return sync result
                    }
                }
                
                // Return sync result for non-encrypted data
                return syncResult;
            };
            
            // Override set to work both sync and async with batching
            this.set = (key, value, options = {}) => {
                // If options indicate encryption or key is sensitive, use async
                if (options.encrypt || (typeof options !== 'object' && options) || this.isSensitiveKey(key)) {
                    return this._setAsync(key, value, options);
                }
                
                // Check if batching is enabled
                if (options.batch !== false && this.config?.enableBatching !== false) {
                    return this.setBatch(key, value, options);
                }
                
                // Otherwise use sync for backward compatibility
                if (typeof options === 'number') {
                    // Legacy: expiresIn as number
                    return this.setSync(key, value, options);
                }
                
                return this.setSync(key, value, options.expiresIn);
            };
        },
        
        async initializeEncryption() {
            // Initialize encryption for sensitive data
            try {
                const security = this.app.getModule('utils/security');
                if (security && security.initializeEncryption) {
                    await security.initializeEncryption();
                    this.security = security;
                    console.log('[Storage] Encryption initialized');
                }
            } catch (e) {
                console.warn('[Storage] Encryption initialization failed:', e);
                // Continue without encryption
            }
        },

        checkStorageAvailable() {
            try {
                const test = '__storage_test__';
                localStorage.setItem(test, test);
                localStorage.removeItem(test);
                console.log('[Storage] localStorage is available');
                return true;
            } catch (e) {
                console.error('[Storage] localStorage not available:', e);
                return false;
            }
        },

        async get(key, defaultValue = null) {
            try {
                // Check cache first for non-encrypted data
                const cached = this.getCached(key);
                if (cached !== null) {
                    return cached;
                }
                
                const item = localStorage.getItem(this.prefix + key);
                if (!item) return defaultValue;

                const data = JSON.parse(item);

                // Check expiry
                if (data.expires && Date.now() > data.expires) {
                    this.remove(key);
                    return defaultValue;
                }
                
                let value;
                
                // Decrypt if encrypted
                if (data.encrypted && this.security) {
                    try {
                        value = await this.security.decryptData(data.value);
                    } catch (err) {
                        console.error('[Storage] Decryption failed:', err);
                        return defaultValue;
                    }
                } else if (data.compressed) {
                    // Decompress if needed
                    value = this.decompress(data.value);
                } else {
                    value = data.value;
                }
                
                // Update cache for non-sensitive data
                if (!data.encrypted) {
                    this.updateCache(key, value, data.expires);
                }

                return value;
            } catch (e) {
                console.error('[Storage] Error getting item:', e);
                return defaultValue;
            }
        },
        
        // Synchronous get for backward compatibility
        getSync(key, defaultValue = null) {
            try {
                // Check cache first
                const cached = this.getCached(key);
                if (cached !== null) {
                    return cached;
                }
                
                const item = localStorage.getItem(this.prefix + key);
                if (!item) return defaultValue;

                const data = JSON.parse(item);

                // Check expiry
                if (data.expires && Date.now() > data.expires) {
                    this.remove(key);
                    return defaultValue;
                }
                
                // Cannot decrypt synchronously
                if (data.encrypted) {
                    console.warn('[Storage] Cannot decrypt synchronously, returning default');
                    return defaultValue;
                }

                let value;
                // Decompress if needed
                if (data.compressed) {
                    value = this.decompress(data.value);
                } else {
                    value = data.value;
                }
                
                // Update cache
                this.updateCache(key, value, data.expires);
                
                return value;
            } catch (e) {
                console.error('[Storage] Error getting item:', e);
                return defaultValue;
            }
        },

        async set(key, value, options = {}) {
            try {
                const { expiresIn = null, encrypt = false } = options;
                const data = {
                    value: value,
                    timestamp: Date.now(),
                    compressed: false,
                    encrypted: false
                };

                if (expiresIn) {
                    data.expires = Date.now() + expiresIn;
                }
                
                // Determine if this should be encrypted
                const shouldEncrypt = encrypt || this.isSensitiveKey(key);
                
                if (shouldEncrypt && this.security) {
                    try {
                        data.value = await this.security.encryptData(value);
                        data.encrypted = true;
                    } catch (err) {
                        console.error('[Storage] Encryption failed:', err);
                        // Fall back to unencrypted
                    }
                } else {
                    // Compress if large and not encrypted
                    const size = JSON.stringify(value).length;
                    if (this.config?.compression !== false && size > 1024) {
                    data.value = this.compress(value);
                    data.compressed = true;
                    }
                }

                await this.performWrite(key, data);
                
                // Update cache
                this.updateCache(key, value, data.expires);
                
                return true;
            } catch (e) {
                console.error('[Storage] Error setting item:', e);
                if (this.isQuotaExceeded(e)) {
                    // Try to clean up old data
                    await this.cleanupOldData();
                    // Retry once
                    try {
                        await this.performWrite(key, JSON.stringify(data));
                        return true;
                    } catch (retryError) {
                        console.error('[Storage] Retry failed:', retryError);
                    }
                }
                return false;
            }
        },
        
        // Synchronous set for backward compatibility
        setSync(key, value, expiresIn = null) {
            try {
                const data = {
                    value: value,
                    timestamp: Date.now(),
                    compressed: false,
                    encrypted: false
                };

                if (expiresIn) {
                    data.expires = Date.now() + expiresIn;
                }

                // Compress if large
                const size = JSON.stringify(value).length;
                if (this.config.compression && size > 1024) {
                    data.value = this.compress(value);
                    data.compressed = true;
                }

                localStorage.setItem(this.prefix + key, JSON.stringify(data));
                return true;
            } catch (e) {
                console.error('[Storage] Error setting item:', e);
                return false;
            }
        },
        
        // Determine if a key contains sensitive data
        isSensitiveKey(key) {
            const sensitivePatterns = [
                /api[_-]?key/i,
                /token/i,
                /password/i,
                /secret/i,
                /credential/i,
                /auth/i,
                /private/i
            ];
            
            return sensitivePatterns.some(pattern => pattern.test(key));
        },

        remove(key) {
            try {
                localStorage.removeItem(this.prefix + key);
                this.cache.delete(key);
                console.log(`[Storage] Removed: ${this.prefix + key}`);
                return true;
            } catch (e) {
                console.error('[Storage] Error removing item:', e);
                return false;
            }
        },

        clear(prefix = null) {
            try {
                if (prefix) {
                    // Clear only items with specific prefix
                    const keys = Object.keys(localStorage);
                    keys.forEach(key => {
                        if (key.startsWith(this.prefix + prefix)) {
                            localStorage.removeItem(key);
                        }
                    });
                } else {
                    // Clear all app items
                    const keys = Object.keys(localStorage);
                    keys.forEach(key => {
                        if (key.startsWith(this.prefix)) {
                            localStorage.removeItem(key);
                        }
                    });
                }
                return true;
            } catch (e) {
                console.error('[Storage] Error clearing items:', e);
                return false;
            }
        },

        compress(data) {
            // Modern approach using TextEncoder for proper Unicode handling
            try {
                const jsonStr = JSON.stringify(data);
                
                // Use TextEncoder to properly handle UTF-8
                const encoder = new TextEncoder();
                const uint8Array = encoder.encode(jsonStr);
                
                // Convert to base64
                let binary = '';
                uint8Array.forEach(byte => {
                    binary += String.fromCharCode(byte);
                });
                
                return btoa(binary);
            } catch (e) {
                console.error('[Storage] Compression failed:', e);
                // Fallback: return uncompressed but marked
                return { uncompressed: true, data: data };
            }
        },

        decompress(data) {
            // Check if data is uncompressed fallback
            if (data && typeof data === 'object' && data.uncompressed) {
                return data.data;
            }
            
            // Modern approach using TextDecoder for proper Unicode handling
            try {
                // Decode from base64
                const binary = atob(data);
                
                // Convert to Uint8Array
                const uint8Array = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) {
                    uint8Array[i] = binary.charCodeAt(i);
                }
                
                // Use TextDecoder to properly handle UTF-8
                const decoder = new TextDecoder();
                const jsonStr = decoder.decode(uint8Array);
                
                return JSON.parse(jsonStr);
            } catch (e) {
                console.error('[Storage] Decompression failed:', e);
                return null;
            }
        },

        getSize() {
            let size = 0;
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    size += localStorage.getItem(key).length;
                }
            });
            return size;
        },

        isQuotaExceeded(e) {
            return e && (
                e.code === 22 ||
                e.code === 1014 ||
                e.name === 'QuotaExceededError' ||
                e.name === 'NS_ERROR_DOM_QUOTA_REACHED'
            );
        },
        
        // Batch write operations for performance
        setBatch(key, value, options = {}) {
            return new Promise((resolve, reject) => {
                this.batchQueue.push({
                    operation: 'set',
                    key,
                    value,
                    options,
                    resolve,
                    reject,
                    timestamp: Date.now()
                });
                
                this.scheduleBatchProcess();
            });
        },
        
        scheduleBatchProcess() {
            if (this.batchTimeout) {
                clearTimeout(this.batchTimeout);
            }
            
            // Process immediately if queue is large
            if (this.batchQueue.length >= this.BATCH_SIZE) {
                this.processBatch();
                return;
            }
            
            // Otherwise debounce
            this.batchTimeout = setTimeout(() => {
                this.processBatch();
            }, this.BATCH_DELAY);
        },
        
        async processBatch() {
            if (this.batchInProgress || this.batchQueue.length === 0) {
                return;
            }
            
            this.batchInProgress = true;
            const batch = [...this.batchQueue];
            this.batchQueue = [];
            
            console.log(`[Storage] Processing batch of ${batch.length} operations`);
            
            try {
                // Group operations by type and deduplicate
                const operations = this.optimizeBatch(batch);
                
                // Process all operations
                await Promise.all(operations.map(async (op) => {
                    try {
                        if (op.operation === 'set') {
                            const result = await this._setAsync(op.key, op.value, op.options);
                            op.resolve(result);
                        } else if (op.operation === 'remove') {
                            const result = this.remove(op.key);
                            op.resolve(result);
                        }
                    } catch (error) {
                        op.reject(error);
                    }
                }));
                
            } catch (error) {
                console.error('[Storage] Batch processing error:', error);
                
                // Reject all pending operations
                batch.forEach(op => {
                    if (op.reject) {
                        op.reject(error);
                    }
                });
            } finally {
                this.batchInProgress = false;
                
                // Process any new items that arrived during batch
                if (this.batchQueue.length > 0) {
                    this.scheduleBatchProcess();
                }
            }
        },
        
        optimizeBatch(batch) {
            // Remove duplicate operations for the same key (keep latest)
            const keyMap = new Map();
            
            batch.forEach(op => {
                keyMap.set(op.key, op);
            });
            
            return Array.from(keyMap.values());
        },
        
        // Optimized write with retry logic
        async performWrite(key, data) {
            const fullKey = this.prefix + key;
            const dataString = typeof data === 'string' ? data : JSON.stringify(data);
            
            try {
                localStorage.setItem(fullKey, dataString);
            } catch (e) {
                if (this.isQuotaExceeded(e)) {
                    await this.cleanupOldData();
                    // Retry once
                    localStorage.setItem(fullKey, dataString);
                } else {
                    throw e;
                }
            }
        },
        
        // Enhanced caching system
        updateCache(key, value, expires = null) {
            // Don't cache if cache is disabled
            if (this.config?.enableCache === false) return;
            
            // Remove oldest entries if cache is full
            if (this.cache.size >= this.CACHE_SIZE) {
                const oldest = this.cache.keys().next().value;
                this.cache.delete(oldest);
            }
            
            this.cache.set(key, {
                value,
                timestamp: Date.now(),
                expires: expires || (Date.now() + this.CACHE_TTL)
            });
        },
        
        getCached(key) {
            if (this.config?.enableCache === false) return null;
            
            const cached = this.cache.get(key);
            if (!cached) return null;
            
            // Check if expired
            if (Date.now() > cached.expires) {
                this.cache.delete(key);
                return null;
            }
            
            // Move to end (LRU)
            this.cache.delete(key);
            this.cache.set(key, cached);
            
            return cached.value;
        },
        
        // Clean up old data when quota is exceeded
        async cleanupOldData() {
            const items = [];
            const keys = Object.keys(localStorage);
            
            // Collect all items with timestamps
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    try {
                        const item = JSON.parse(localStorage.getItem(key));
                        if (item && item.timestamp) {
                            items.push({ key, timestamp: item.timestamp, size: key.length + localStorage.getItem(key).length });
                        }
                    } catch (e) {
                        // Invalid item, can be removed
                        localStorage.removeItem(key);
                    }
                }
            });
            
            // Sort by timestamp (oldest first) and prioritize large items
            items.sort((a, b) => {
                const ageWeight = (Date.now() - a.timestamp) - (Date.now() - b.timestamp);
                const sizeWeight = (b.size - a.size) * 0.1; // Size is secondary factor
                return ageWeight + sizeWeight;
            });
            
            // Remove oldest/largest 25% of items
            const toRemove = Math.floor(items.length * 0.25);
            let freedSpace = 0;
            
            for (let i = 0; i < toRemove; i++) {
                freedSpace += items[i].size;
                localStorage.removeItem(items[i].key);
                this.cache.delete(items[i].key.replace(this.prefix, ''));
            }
            
            console.log(`[Storage] Cleaned up ${toRemove} old items, freed ${freedSpace} bytes`);
        },
        
        setupPeriodicCleanup() {
            // Clean up expired cache entries every 5 minutes
            if (this.cleanupInterval) {
                clearInterval(this.cleanupInterval);
            }
            
            this.cleanupInterval = setInterval(() => {
                this.cleanupExpiredCache();
                this.cleanupExpiredStorage();
            }, 5 * 60 * 1000);
        },
        
        cleanupExpiredCache() {
            const now = Date.now();
            let cleaned = 0;
            
            for (const [key, data] of this.cache) {
                if (now > data.expires) {
                    this.cache.delete(key);
                    cleaned++;
                }
            }
            
            if (cleaned > 0) {
                console.log(`[Storage] Cleaned ${cleaned} expired cache entries`);
            }
        },
        
        cleanupExpiredStorage() {
            const keys = Object.keys(localStorage);
            let cleaned = 0;
            
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    try {
                        const item = JSON.parse(localStorage.getItem(key));
                        if (item && item.expires && Date.now() > item.expires) {
                            localStorage.removeItem(key);
                            this.cache.delete(key.replace(this.prefix, ''));
                            cleaned++;
                        }
                    } catch (e) {
                        // Invalid item, remove it
                        localStorage.removeItem(key);
                        cleaned++;
                    }
                }
            });
            
            if (cleaned > 0) {
                console.log(`[Storage] Cleaned ${cleaned} expired storage items`);
            }
        },
        
        // Migrate existing data to use new storage format
        async migrateData() {
            const keys = Object.keys(localStorage);
            let migrated = 0;
            
            for (const key of keys) {
                if (key.startsWith(this.prefix)) {
                    try {
                        const item = localStorage.getItem(key);
                        const data = JSON.parse(item);
                        
                        // Check if it's old format (direct value storage)
                        if (!data.hasOwnProperty('timestamp')) {
                            // Migrate to new format
                            const cleanKey = key.replace(this.prefix, '');
                            await this.set(cleanKey, data);
                            migrated++;
                        }
                    } catch (e) {
                        // Not JSON, likely old format
                        const value = localStorage.getItem(key);
                        const cleanKey = key.replace(this.prefix, '');
                        await this.set(cleanKey, value);
                        migrated++;
                    }
                }
            }
            
            if (migrated > 0) {
                console.log(`[Storage] Migrated ${migrated} items to new format`);
            }
        },
        
        // Get performance statistics
        getPerformanceStats() {
            return {
                cacheSize: this.cache.size,
                cacheHitRate: this.cacheHits / Math.max(this.cacheRequests, 1),
                batchQueueSize: this.batchQueue.length,
                batchInProgress: this.batchInProgress,
                storageSize: this.getSize(),
                totalItems: Object.keys(localStorage).filter(k => k.startsWith(this.prefix)).length
            };
        },
        
        // Cleanup method for module unloading
        cleanup() {
            console.log('[Storage] Cleaning up storage module');
            
            // Clear intervals
            if (this.cleanupInterval) {
                clearInterval(this.cleanupInterval);
                this.cleanupInterval = null;
            }
            
            // Clear batch timeout
            if (this.batchTimeout) {
                clearTimeout(this.batchTimeout);
                this.batchTimeout = null;
            }
            
            // Process any remaining batch operations
            if (this.batchQueue.length > 0) {
                this.processBatch();
            }
            
            // Clear cache
            this.cache.clear();
            
            console.log('[Storage] Storage cleanup completed');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('storage', storage);
    }
})();