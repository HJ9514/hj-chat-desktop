/**
 * Encrypted Storage Utility
 *
 * Provides encrypted storage using IndexedDB with AES-256-GCM encryption
 * Better than localStorage for large amounts of data and offline-first capabilities
 */

(function() {
    'use strict';

    const EncryptedStorage = {
        name: 'utils/encrypted-storage',

        DB_NAME: 'hj_chat_encrypted_db',
        DB_VERSION: 1,
        STORE_NAME: 'encrypted_data',

        db: null,
        encryptionKey: null,

        async init(app) {
            console.log('[EncryptedStorage] Initializing encrypted IndexedDB storage');
            this.app = app;

            try {
                await this.initDatabase();
                await this.initEncryption();
                console.log('[EncryptedStorage] Initialization complete');
            } catch (error) {
                console.error('[EncryptedStorage] Initialization failed:', error);
            }

            return this;
        },

        /**
         * Initialize IndexedDB
         */
        async initDatabase() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

                request.onerror = () => {
                    console.error('[EncryptedStorage] Failed to open database');
                    reject(request.error);
                };

                request.onsuccess = () => {
                    this.db = request.result;
                    console.log('[EncryptedStorage] Database opened successfully');
                    resolve(this.db);
                };

                request.onupgradeneeded = (event) => {
                    const db = event.target.result;

                    // Create object store if it doesn't exist
                    if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                        const objectStore = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });

                        // Create indexes
                        objectStore.createIndex('timestamp', 'timestamp', { unique: false });
                        objectStore.createIndex('category', 'category', { unique: false });

                        console.log('[EncryptedStorage] Object store created');
                    }
                };
            });
        },

        /**
         * Initialize encryption key
         */
        async initEncryption() {
            // Check for existing key in sessionStorage
            const storedKeyData = sessionStorage.getItem('hj_chat_encryption_key');

            if (storedKeyData) {
                try {
                    // Import existing key
                    const keyData = Uint8Array.from(atob(storedKeyData), c => c.charCodeAt(0));
                    this.encryptionKey = await crypto.subtle.importKey(
                        'raw',
                        keyData,
                        { name: 'AES-GCM' },
                        false, // non-extractable for security
                        ['encrypt', 'decrypt']
                    );
                    return;
                } catch (error) {
                    console.warn('[EncryptedStorage] Failed to import existing key, generating new one');
                }
            }

            // Generate new key
            this.encryptionKey = await crypto.subtle.generateKey(
                { name: 'AES-GCM', length: 256 },
                false, // non-extractable
                ['encrypt', 'decrypt']
            );

            console.log('[EncryptedStorage] New encryption key generated');
        },

        /**
         * Encrypt data
         */
        async encrypt(data) {
            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(JSON.stringify(data));

            // Generate random IV
            const iv = crypto.getRandomValues(new Uint8Array(12));

            // Encrypt
            const encrypted = await crypto.subtle.encrypt(
                { name: 'AES-GCM', iv },
                this.encryptionKey,
                dataBuffer
            );

            // Combine IV and encrypted data
            const combined = new Uint8Array(iv.length + encrypted.byteLength);
            combined.set(iv);
            combined.set(new Uint8Array(encrypted), iv.length);

            // Return base64 encoded
            return btoa(String.fromCharCode(...combined));
        },

        /**
         * Decrypt data
         */
        async decrypt(encryptedData) {
            // Decode from base64
            const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));

            // Extract IV and data
            const iv = combined.slice(0, 12);
            const data = combined.slice(12);

            // Decrypt
            const decrypted = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv },
                this.encryptionKey,
                data
            );

            // Decode and parse
            const decoder = new TextDecoder();
            const jsonString = decoder.decode(decrypted);
            return JSON.parse(jsonString);
        },

        /**
         * Save encrypted data to IndexedDB
         */
        async set(key, value, category = 'default') {
            if (!this.db) {
                throw new Error('Database not initialized');
            }

            try {
                // Encrypt the value
                const encryptedValue = await this.encrypt(value);

                // Create transaction
                const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
                const store = transaction.objectStore(this.STORE_NAME);

                // Prepare data object
                const dataObject = {
                    id: key,
                    encrypted: encryptedValue,
                    category,
                    timestamp: Date.now()
                };

                // Store
                const request = store.put(dataObject);

                return new Promise((resolve, reject) => {
                    request.onsuccess = () => resolve(true);
                    request.onerror = () => reject(request.error);
                });
            } catch (error) {
                console.error('[EncryptedStorage] Set error:', error);
                throw error;
            }
        },

        /**
         * Get and decrypt data from IndexedDB
         */
        async get(key) {
            if (!this.db) {
                throw new Error('Database not initialized');
            }

            try {
                const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
                const store = transaction.objectStore(this.STORE_NAME);
                const request = store.get(key);

                return new Promise((resolve, reject) => {
                    request.onsuccess = async () => {
                        const result = request.result;
                        if (!result) {
                            resolve(null);
                            return;
                        }

                        try {
                            const decrypted = await this.decrypt(result.encrypted);
                            resolve(decrypted);
                        } catch (error) {
                            console.error('[EncryptedStorage] Decryption error:', error);
                            reject(error);
                        }
                    };
                    request.onerror = () => reject(request.error);
                });
            } catch (error) {
                console.error('[EncryptedStorage] Get error:', error);
                throw error;
            }
        },

        /**
         * Delete data from IndexedDB
         */
        async delete(key) {
            if (!this.db) {
                throw new Error('Database not initialized');
            }

            const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.delete(key);

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(true);
                request.onerror = () => reject(request.error);
            });
        },

        /**
         * Get all keys
         */
        async keys() {
            if (!this.db) {
                throw new Error('Database not initialized');
            }

            const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.getAllKeys();

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        },

        /**
         * Get all data in a category
         */
        async getByCategory(category) {
            if (!this.db) {
                throw new Error('Database not initialized');
            }

            const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
            const store = transaction.objectStore(this.STORE_NAME);
            const index = store.index('category');
            const request = index.getAll(category);

            return new Promise((resolve, reject) => {
                request.onsuccess = async () => {
                    try {
                        const results = await Promise.all(
                            request.result.map(async (item) => ({
                                id: item.id,
                                data: await this.decrypt(item.encrypted),
                                timestamp: item.timestamp
                            }))
                        );
                        resolve(results);
                    } catch (error) {
                        reject(error);
                    }
                };
                request.onerror = () => reject(request.error);
            });
        },

        /**
         * Clear all data in a category
         */
        async clearCategory(category) {
            const items = await this.getByCategory(category);
            const transaction = this.db.transaction([this.STORE_NAME], 'readwrite');
            const store = transaction.objectStore(this.STORE_NAME);

            const promises = items.map(item =>
                new Promise((resolve, reject) => {
                    const request = store.delete(item.id);
                    request.onsuccess = () => resolve();
                    request.onerror = () => reject(request.error);
                })
            );

            await Promise.all(promises);
            return items.length;
        },

        /**
         * Get storage statistics
         */
        async getStats() {
            if (!this.db) {
                return { total: 0, byCategory: {} };
            }

            const transaction = this.db.transaction([this.STORE_NAME], 'readonly');
            const store = transaction.objectStore(this.STORE_NAME);
            const request = store.getAll();

            return new Promise((resolve, reject) => {
                request.onsuccess = () => {
                    const items = request.result;
                    const byCategory = {};

                    items.forEach(item => {
                        byCategory[item.category] = (byCategory[item.category] || 0) + 1;
                    });

                    resolve({
                        total: items.length,
                        byCategory,
                        oldestTimestamp: Math.min(...items.map(i => i.timestamp)),
                        newestTimestamp: Math.max(...items.map(i => i.timestamp))
                    });
                };
                request.onerror = () => reject(request.error);
            });
        },

        /**
         * Migrate data from localStorage
         */
        async migrateFromLocalStorage(prefix = 'hj_chat_') {
            console.log('[EncryptedStorage] Migrating from localStorage...');
            let migrated = 0;

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(prefix)) {
                    try {
                        const value = localStorage.getItem(key);
                        const data = JSON.parse(value);
                        await this.set(key, data, 'migrated');
                        migrated++;
                    } catch (error) {
                        console.warn(`[EncryptedStorage] Failed to migrate ${key}:`, error);
                    }
                }
            }

            console.log(`[EncryptedStorage] Migrated ${migrated} items from localStorage`);
            return migrated;
        },

        /**
         * Close database connection
         */
        close() {
            if (this.db) {
                this.db.close();
                this.db = null;
                console.log('[EncryptedStorage] Database closed');
            }
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/encrypted-storage', EncryptedStorage);
    }

    // Export globally
    window.EncryptedStorage = EncryptedStorage;
})();
