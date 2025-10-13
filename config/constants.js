/**
 * Application Constants
 * Centralized configuration values to avoid magic numbers
 */

module.exports = {
    STORAGE: {
        BATCH_SIZE: 10,
        BATCH_DELAY_MS: 50,
        CACHE_SIZE: 100,
        CACHE_TTL_MS: 5 * 60 * 1000,  // 5 minutes
        MAX_KEY_LENGTH: 256,
        MAX_VALUE_SIZE_BYTES: 10 * 1024 * 1024  // 10MB
    },

    TIMEOUTS: {
        API_REQUEST_MS: 30000,  // 30 seconds
        AUTH_MS: 5000,  // 5 seconds
        HEALTH_CHECK_MS: 30000,  // 30 seconds
        RECONNECT_DELAY_MS: 5000,  // 5 seconds
        MAX_RECONNECT_ATTEMPTS: 10
    },

    SECURITY: {
        MAX_FAILED_AUTH_ATTEMPTS: 5,
        LOCKOUT_DURATION_MS: 15 * 60 * 1000,  // 15 minutes
        TOKEN_EXPIRY_MS: 24 * 60 * 60 * 1000,  // 24 hours
        SESSION_TIMEOUT_MS: 30 * 60 * 1000,  // 30 minutes
        MIN_PASSWORD_LENGTH: 12,
        BCRYPT_SALT_ROUNDS: 12,
        MIN_API_KEY_LENGTH: 10
    },

    RATE_LIMITS: {
        OLLAMA: { requests: 100, windowMs: 60000 },  // 100/min
        OPENAI: { requests: 50, windowMs: 60000 },  // 50/min
        ANTHROPIC: { requests: 40, windowMs: 60000 },  // 40/min
        GEMINI: { requests: 15, windowMs: 60000 }  // 15/min (free tier)
    },

    FILE_SIZES: {
        MAX_UPLOAD_MB: 20,
        MAX_CHAT_EXPORT_MB: 50
    },

    UI: {
        TOAST_DURATION_MS: 5000,
        ANIMATION_DURATION_MS: 300,
        DEBOUNCE_DELAY_MS: 500
    },

    PORTS: {
        MCP_BRIDGE: 8765,
        OLLAMA: 11434,
        MIN_PORT: 1024,
        MAX_PORT: 65535
    }
};
