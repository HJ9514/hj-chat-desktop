// Secure Storage Module
// Provides encrypted storage using IndexedDB with key derivation
(function() {
    'use strict';

    const SecureStorage = {
        name: 'utils/secure-storage',
        dbName: 'HJChatSecureStorage',
        dbVersion: 1,
        db: null,
        masterKey: null,
        keyDerivationSalt: null,

        /**
         * Initialize secure storage
         */
        async init(app) {
            console.log('[SecureStorage] Initializing secure storage');
            this.app = app;

            try {
                await this.openDatabase();
                await this.initializeEncryption();
                return this;
            } catch (error) {
                console.error('[SecureStorage] Initialization failed:', error);
                throw error;
            }
        },

        /**
         * Open IndexedDB database
         */
        openDatabase() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(this.dbName, this.dbVersion);

                request.onerror = () => {
                    console.error('[SecureStorage] Failed to open database');
                    reject(request.error);
                };

                request.onsuccess = () => {
                    this.db = request.result;
                    console.log('[SecureStorage] Database opened successfully');
                    resolve();
                };

                request.onupgradeneeded = (event) => {
                    const db = event.target.result;

                    // Create object stores with optimized indexes
                    if (!db.objectStoreNames.contains('encrypted_data')) {
                        const store = db.createObjectStore('encrypted_data', { keyPath: 'key' });
                        // Indexed for efficient timestamp-based queries (e.g., cleanup, sorting)
                        store.createIndex('timestamp', 'timestamp', { unique: false });
                        // Composite index for efficient queries by key + timestamp
                        store.createIndex('key_timestamp', ['key', 'timestamp'], { unique: false });
                    }

                    if (!db.objectStoreNames.contains('keys')) {
                        const store = db.createObjectStore('keys', { keyPath: 'id' });
                        // Index for efficient lookup by creation date
                        store.createIndex('created', 'created', { unique: false });
                    }

                    console.log('[SecureStorage] Database schema upgraded');
                };
            });
        },

        /**
         * Initialize encryption with key derivation
         */
        async initializeEncryption() {
            try {
                // Check if we have a stored salt
                const storedSalt = await this.getFromStore('keys', 'derivation_salt');

                if (storedSalt) {
                    this.keyDerivationSalt = new Uint8Array(storedSalt.salt);
                } else {
                    // Generate new salt
                    this.keyDerivationSalt = crypto.getRandomValues(new Uint8Array(16));
                    await this.saveToStore('keys', {
                        id: 'derivation_salt',
                        salt: Array.from(this.keyDerivationSalt),
                        created: Date.now()
                    });
                }

                // Derive master key from session (no persistent storage)
                await this.deriveMasterKey();

                console.log('[SecureStorage] Encryption initialized');
            } catch (error) {
                console.error('[SecureStorage] Failed to initialize encryption:', error);
                throw error;
            }
        },

        /**
         * Derive master key using PBKDF2
         */
        async deriveMasterKey() {
            // Use session-specific data as key material
            const sessionData = sessionStorage.getItem('hj_session_id') || 
                               crypto.randomUUID();
            
            // Store session ID for this session only
            if (!sessionStorage.getItem('hj_session_id')) {
                sessionStorage.setItem('hj_session_id', sessionData);
            }

            // Convert string to ArrayBuffer
            const encoder = new TextEncoder();
            const keyMaterial = encoder.encode(sessionData);

            // Import key material
            const importedKey = await crypto.subtle.importKey(
                'raw',
                keyMaterial,
                'PBKDF2',
                false,
                ['deriveBits', 'deriveKey']
            );

            // Derive actual encryption key
            this.masterKey = await crypto.subtle.deriveKey(
                {
                    name: 'PBKDF2',
                    salt: this.keyDerivationSalt,
                    iterations: 100000, // High iteration count for security
                    hash: 'SHA-256'
                },
                importedKey,
                { name: 'AES-GCM', length: 256 },
                false, // Not extractable - cannot be exported
                ['encrypt', 'decrypt']
            );

            console.log('[SecureStorage] Master key derived');
        },

        /**
         * Encrypt data using AES-GCM
         * @param {any} data - Data to encrypt
         * @returns {Object} - Encrypted data with IV
         */
        async encrypt(data) {
            try {
                // Convert data to string
                const jsonString = JSON.stringify(data);
                const encoder = new TextEncoder();
                const dataBuffer = encoder.encode(jsonString);

                // Generate random IV
                const iv = crypto.getRandomValues(new Uint8Array(12));

                // Encrypt
                const encryptedData = await crypto.subtle.encrypt(
                    { name: 'AES-GCM', iv },
                    this.masterKey,
                    dataBuffer
                );

                return {
                    encrypted: Array.from(new Uint8Array(encryptedData)),
                    iv: Array.from(iv),
                    timestamp: Date.now()
                };
            } catch (error) {
                console.error('[SecureStorage] Encryption failed:', error);
                throw error;
            }
        },

        /**
         * Decrypt data using AES-GCM
         * @param {Object} encryptedData - Encrypted data with IV
         * @returns {any} - Decrypted data
         */
        async decrypt(encryptedData) {
            try {
                const { encrypted, iv } = encryptedData;

                // Convert arrays back to Uint8Array
                const encryptedBuffer = new Uint8Array(encrypted);
                const ivBuffer = new Uint8Array(iv);

                // Decrypt
                const decryptedBuffer = await crypto.subtle.decrypt(
                    { name: 'AES-GCM', iv: ivBuffer },
                    this.masterKey,
                    encryptedBuffer
                );

                // Convert back to string and parse JSON
                const decoder = new TextDecoder();
                const jsonString = decoder.decode(decryptedBuffer);
                return JSON.parse(jsonString);
            } catch (error) {
                console.error('[SecureStorage] Decryption failed:', error);
                throw error;
            }
        },

        /**
         * Store data securely
         * @param {string} key - Storage key
         * @param {any} value - Value to store
         */
        async setSecure(key, value) {
            try {
                const encryptedData = await this.encrypt(value);
                await this.saveToStore('encrypted_data', {
                    key,
                    ...encryptedData
                });
                console.log(`[SecureStorage] Stored encrypted data for key: ${key}`);
            } catch (error) {
                console.error(`[SecureStorage] Failed to store data for key: ${key}`, error);
                throw error;
            }
        },

        /**
         * Retrieve data securely
         * @param {string} key - Storage key
         * @returns {any} - Decrypted value
         */
        async getSecure(key) {
            try {
                const encryptedData = await this.getFromStore('encrypted_data', key);
                
                if (!encryptedData) {
                    return null;
                }

                const decryptedValue = await this.decrypt(encryptedData);
                return decryptedValue;
            } catch (error) {
                console.error(`[SecureStorage] Failed to retrieve data for key: ${key}`, error);
                return null;
            }
        },

        /**
         * Remove data
         * @param {string} key - Storage key
         */
        async removeSecure(key) {
            try {
                await this.removeFromStore('encrypted_data', key);
                console.log(`[SecureStorage] Removed data for key: ${key}`);
            } catch (error) {
                console.error(`[SecureStorage] Failed to remove data for key: ${key}`, error);
                throw error;
            }
        },

        /**
         * Clear all secure storage
         */
        async clearAll() {
            try {
                await this.clearStore('encrypted_data');
                console.log('[SecureStorage] All encrypted data cleared');
            } catch (error) {
                console.error('[SecureStorage] Failed to clear data:', error);
                throw error;
            }
        },

        /**
         * Rotate encryption key
         */
        async rotateKey() {
            try {
                console.log('[SecureStorage] Starting key rotation...');

                // Get all encrypted data
                const allData = await this.getAllFromStore('encrypted_data');

                // Decrypt with old key
                const decryptedData = [];
                for (const item of allData) {
                    const decrypted = await this.decrypt(item);
                    decryptedData.push({ key: item.key, value: decrypted });
                }

                // Generate new salt
                this.keyDerivationSalt = crypto.getRandomValues(new Uint8Array(16));
                await this.saveToStore('keys', {
                    id: 'derivation_salt',
                    salt: Array.from(this.keyDerivationSalt),
                    created: Date.now()
                });

                // Derive new key
                await this.deriveMasterKey();

                // Re-encrypt all data with new key
                for (const { key, value } of decryptedData) {
                    await this.setSecure(key, value);
                }

                console.log('[SecureStorage] Key rotation completed');
            } catch (error) {
                console.error('[SecureStorage] Key rotation failed:', error);
                throw error;
            }
        },

        // IndexedDB helper methods
        saveToStore(storeName, data) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.put(data);

                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        },

        getFromStore(storeName, key) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.get(key);

                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        },

        getAllFromStore(storeName) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();

                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        },

        removeFromStore(storeName, key) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.delete(key);

                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        },

        clearStore(storeName) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.clear();

                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        },

        /**
         * Cleanup and close database
         */
        cleanup() {
            if (this.db) {
                this.db.close();
                this.db = null;
            }
            this.masterKey = null;
            console.log('[SecureStorage] Cleanup completed');
        }
    };

    // Register module
    if (window.OllamaApp) {
        window.OllamaApp.registerModule('utils/secure-storage', SecureStorage);
    }

    // Export to global scope
    window.SecureStorage = SecureStorage;
})();
