#!/usr/bin/env node

/**
 * MCP Bridge Server
 *
 * This server acts as a bridge between the browser-based HJ Chat UI
 * and MCP (Model Context Protocol) servers. It handles:
 * - WebSocket connections from the browser
 * - Spawning MCP server processes
 * - Bidirectional communication via stdio
 */

const WebSocket = require('ws');
const { spawn, execFile } = require('child_process');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');

// Port validation constants
const MIN_PORT = 1024;  // Avoid system/privileged ports (0-1023)
const MAX_PORT = 65535;  // Maximum valid port number
const DEFAULT_PORT = 8765;

// Validate and sanitize port number
function validatePort(port) {
    const portNum = parseInt(port, 10);

    if (isNaN(portNum)) {
        console.warn(`[Security] Invalid port "${port}" - using default ${DEFAULT_PORT}`);
        return DEFAULT_PORT;
    }

    if (portNum < MIN_PORT) {
        console.error(`[Security] Port ${portNum} is below minimum ${MIN_PORT} (privileged ports) - using default ${DEFAULT_PORT}`);
        return DEFAULT_PORT;
    }

    if (portNum > MAX_PORT) {
        console.error(`[Security] Port ${portNum} exceeds maximum ${MAX_PORT} - using default ${DEFAULT_PORT}`);
        return DEFAULT_PORT;
    }

    return portNum;
}

const PORT = validatePort(process.env.MCP_BRIDGE_PORT || DEFAULT_PORT);
console.log(`[Server] Using validated port: ${PORT}`);

const connections = new Map();

// Load MCP configuration
let mcpConfig = {};
try {
    const configPath = path.join(__dirname, 'mcp-config.json');
    if (fs.existsSync(configPath)) {
        mcpConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        console.log('[Config] MCP configuration loaded successfully');
    } else {
        console.log('[Config] No mcp-config.json found, using defaults');
    }
} catch (error) {
    console.error('[Config] Failed to load mcp-config.json:', error.message);
}

// Load authentication configuration
let authConfig = {};
try {
    const authConfigPath = path.join(__dirname, 'mcp-auth-config.json');
    if (fs.existsSync(authConfigPath)) {
        authConfig = JSON.parse(fs.readFileSync(authConfigPath, 'utf8'));
        console.log('[Auth] Authentication configuration loaded successfully');
    } else {
        console.log('[Auth] No mcp-auth-config.json found, will use environment variables or generate token');
    }
} catch (error) {
    console.error('[Auth] Failed to load mcp-auth-config.json:', error.message);
}
const rateLimiters = new Map();
const authenticatedClients = new Map(); // Changed to Map to store more auth details
const failedAttempts = new Map(); // Track failed authentication attempts

// Enhanced security configuration with Windows support
const ALLOWED_COMMANDS = [
    '@modelcontextprotocol/server-filesystem',
    '@modelcontextprotocol/server-github',
    '@modelcontextprotocol/server-memory',
    '@modelcontextprotocol/server-postgres',
    '@modelcontextprotocol/server-slack',
    '@modelcontextprotocol/server-gdrive',
    // Windows-specific MCP servers
    '@modelcontextprotocol\\server-filesystem',
    '@modelcontextprotocol\\server-github',
    '@modelcontextprotocol\\server-memory',
    '@modelcontextprotocol\\server-postgres',
    '@modelcontextprotocol\\server-slack',
    '@modelcontextprotocol\\server-gdrive'
];

// Production security settings - merge with auth config if available
const SECURITY_CONFIG = authConfig.security || {
    MAX_FAILED_ATTEMPTS: 5,
    LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
    TOKEN_EXPIRY: 60 * 60 * 1000, // 1 hour
    MAX_CONNECTIONS_PER_IP: 5,
    RATE_LIMIT_WINDOW: 60 * 1000, // 1 minute
    RATE_LIMIT_MAX_REQUESTS: 50
};

// Normalize security config keys
if (authConfig.security) {
    SECURITY_CONFIG.MAX_FAILED_ATTEMPTS = authConfig.security.maxFailedAttempts || SECURITY_CONFIG.MAX_FAILED_ATTEMPTS;
    SECURITY_CONFIG.LOCKOUT_DURATION = authConfig.security.lockoutDuration || SECURITY_CONFIG.LOCKOUT_DURATION;
    SECURITY_CONFIG.TOKEN_EXPIRY = authConfig.security.tokenExpiry || SECURITY_CONFIG.TOKEN_EXPIRY;
    SECURITY_CONFIG.MAX_CONNECTIONS_PER_IP = authConfig.security.maxConnectionsPerIP || SECURITY_CONFIG.MAX_CONNECTIONS_PER_IP;
    SECURITY_CONFIG.RATE_LIMIT_WINDOW = authConfig.security.rateLimitWindow || SECURITY_CONFIG.RATE_LIMIT_WINDOW;
    SECURITY_CONFIG.RATE_LIMIT_MAX_REQUESTS = authConfig.security.rateLimitMaxRequests || SECURITY_CONFIG.RATE_LIMIT_MAX_REQUESTS;
}

// Generate secure auth tokens
function generateSecureToken() {
    const timestamp = Date.now();
    const randomBytes = crypto.randomBytes(32);
    const combined = Buffer.concat([Buffer.from(timestamp.toString()), randomBytes]);
    return crypto.createHash('sha256').update(combined).digest('hex');
}

// Use auth config if available, otherwise environment variable, otherwise generate
const AUTH_TOKEN = authConfig.authToken || process.env.MCP_AUTH_TOKEN || generateSecureToken();
const SESSION_SECRET = authConfig.sessionSecret || process.env.MCP_SESSION_SECRET || crypto.randomBytes(64).toString('hex');
// Security: Never log tokens to console
if (process.env.NODE_ENV === 'development') {
    console.log('[Dev] MCP Bridge Server starting with authentication enabled');
} else {
    console.log('[Security] Production mode: Auth token generated securely');
}

// Function to create WebSocket server with automatic port selection
function createWebSocketServer(startPort, maxRetries = 5) {
    let currentPort = startPort;
    let retries = 0;

    return new Promise((resolve, reject) => {
        function tryPort() {
            const wss = new WebSocket.Server({
                port: currentPort,
                verifyClient: (info) => {
                    // Allow connections from Electron app (file://) and localhost only
                    const origin = info.origin || info.req.headers.origin;
                    const allowedOrigins = [
                        'file://',
                        'http://localhost',
                        'http://127.0.0.1',
                        'ws://localhost',
                        'ws://127.0.0.1'
                    ];

                    // If no origin header, check if it's from localhost
                    if (!origin) {
                        const remoteAddress = info.req.socket.remoteAddress;
                        return remoteAddress === '127.0.0.1' ||
                               remoteAddress === '::1' ||
                               remoteAddress === '::ffff:127.0.0.1';
                    }

                    const isAllowed = allowedOrigins.some(allowed => origin.startsWith(allowed));
                    if (!isAllowed) {
                        console.warn(`[Security] Rejected connection from origin: ${origin}`);
                    }
                    return isAllowed;
                }
            });

            wss.on('listening', () => {
                console.log(`[MCP Bridge] MCP Bridge Server listening on ws://localhost:${currentPort}/mcp`);
                resolve({ wss, port: currentPort });
            });

            wss.on('error', (error) => {
                if (error.code === 'EADDRINUSE') {
                    wss.close();
                    retries++;
                    if (retries < maxRetries) {
                        currentPort++;
                        console.warn(`[MCP Bridge] Port ${currentPort - 1} in use, trying port ${currentPort}...`);
                        setTimeout(tryPort, 100);
                    } else {
                        console.error(`[MCP Bridge Error] Could not find available port after ${maxRetries} attempts`);
                        reject(new Error(`Failed to start MCP Bridge: No available ports (tried ${startPort}-${currentPort})`));
                    }
                } else {
                    console.error('[MCP Bridge Error] WebSocket server error:', error);
                    reject(error);
                }
            });
        }

        tryPort();
    });
}

// Start the WebSocket server with automatic port selection
let wss;
let actualPort = PORT;
createWebSocketServer(PORT).then(({ wss: server, port }) => {
    wss = server;
    actualPort = port;
    console.log(`[MCP Bridge] MCP Bridge Server ready`);
    console.log(`======================================`);
    console.log('SECURITY: Authentication required');
    console.log('Token has been generated securely');
    console.log('Configure your client with the MCP_AUTH_TOKEN environment variable');
    console.log(`[MCP Bridge] ======================================`);
    console.log('Available MCP servers can be installed with:');
    console.log('  npm install -g @modelcontextprotocol/server-filesystem');
    console.log('  npm install -g @modelcontextprotocol/server-github');
    console.log('  npm install -g @modelcontextprotocol/server-postgres');
    console.log('  npm install -g @modelcontextprotocol/server-slack');
    console.log('  npm install -g @modelcontextprotocol/server-gdrive');
    console.log('  npm install -g @modelcontextprotocol/server-memory');

    // Set up connection handler
    setupConnectionHandler(wss);
}).catch(error => {
    console.error('[MCP Bridge] Failed to start server:', error.message);
    process.exit(1);
});

// Authentication handler
function handleAuthentication(message, clientId, ws) {
    const now = Date.now();
    
    // Check for lockout
    if (failedAttempts.has(clientId)) {
        const attempts = failedAttempts.get(clientId);
        if (attempts.count >= SECURITY_CONFIG.MAX_FAILED_ATTEMPTS) {
            const lockoutEnd = attempts.lastAttempt + SECURITY_CONFIG.LOCKOUT_DURATION;
            if (now < lockoutEnd) {
                const remainingTime = Math.ceil((lockoutEnd - now) / 1000);
                ws.send(JSON.stringify({
                    type: 'auth-lockout',
                    retryAfter: remainingTime,
                    error: `Too many failed attempts. Locked out for ${remainingTime} seconds.`
                }));
                return { success: false, reason: 'lockout' };
            } else {
                // Lockout expired, reset attempts
                failedAttempts.delete(clientId);
            }
        }
    }
    
    // Validate token
    if (!message.token || message.token !== AUTH_TOKEN) {
        // Record failed attempt
        const attempts = failedAttempts.get(clientId) || { count: 0, lastAttempt: 0 };
        attempts.count++;
        attempts.lastAttempt = now;
        failedAttempts.set(clientId, attempts);
        
        ws.send(JSON.stringify({
            type: 'auth-error',
            error: 'Invalid authentication token',
            attemptsRemaining: Math.max(0, SECURITY_CONFIG.MAX_FAILED_ATTEMPTS - attempts.count)
        }));
        
        return { success: false, reason: 'invalid_token' };
    }
    
    // Check connection limits
    const ipConnections = Array.from(authenticatedClients.values())
        .filter(auth => auth.ip === clientId).length;
    
    if (ipConnections >= SECURITY_CONFIG.MAX_CONNECTIONS_PER_IP) {
        ws.send(JSON.stringify({
            type: 'auth-error',
            error: 'Maximum connections per IP exceeded'
        }));
        return { success: false, reason: 'connection_limit' };
    }
    
    // Success - store authentication data
    const authData = {
        authenticatedAt: now,
        expiresAt: now + SECURITY_CONFIG.TOKEN_EXPIRY,
        ip: clientId,
        userAgent: message.userAgent || 'unknown'
    };
    
    authenticatedClients.set(clientId, authData);
    
    // Clear failed attempts
    failedAttempts.delete(clientId);
    
    ws.send(JSON.stringify({
        type: 'auth-success',
        expiresIn: SECURITY_CONFIG.TOKEN_EXPIRY,
        sessionId: crypto.createHash('sha256').update(clientId + now).digest('hex')
    }));
    
    return { success: true };
}

// Check if client is authenticated and session is valid
function isAuthenticated(clientId) {
    if (!authenticatedClients.has(clientId)) {
        return false;
    }
    
    const authData = authenticatedClients.get(clientId);
    if (Date.now() > authData.expiresAt) {
        authenticatedClients.delete(clientId);
        return false;
    }
    
    return true;
}

// Enhanced rate limiting with exponential backoff
function checkRateLimit(clientId, ws) {
    const now = Date.now();
    const config = SECURITY_CONFIG;
    
    if (!rateLimiters.has(clientId)) {
        rateLimiters.set(clientId, { 
            requests: [], 
            violations: 0, 
            lastViolation: 0,
            backoffUntil: 0
        });
    }
    
    const limiter = rateLimiters.get(clientId);
    
    // Check if client is in backoff period
    if (now < limiter.backoffUntil) {
        const remainingTime = Math.ceil((limiter.backoffUntil - now) / 1000);
        ws.send(JSON.stringify({
            type: 'rate_limit_backoff',
            retryAfter: remainingTime,
            error: `Rate limited. Retry after ${remainingTime} seconds.`
        }));
        return false;
    }
    
    // Clean old requests
    const validRequests = limiter.requests.filter(time => now - time < config.RATE_LIMIT_WINDOW);
    
    if (validRequests.length >= config.RATE_LIMIT_MAX_REQUESTS) {
        limiter.violations++;
        limiter.lastViolation = now;
        
        // Exponential backoff: 2^violations seconds, max 1 hour
        const backoffSeconds = Math.min(Math.pow(2, limiter.violations), 3600);
        limiter.backoffUntil = now + (backoffSeconds * 1000);
        
        console.warn(`[Security] Rate limit exceeded for ${clientId}. Backoff: ${backoffSeconds}s`);
        
        ws.send(JSON.stringify({
            type: 'rate_limit_exceeded',
            retryAfter: backoffSeconds,
            violations: limiter.violations,
            error: `Rate limit exceeded. Exponential backoff applied: ${backoffSeconds}s`
        }));
        
        return false;
    }
    
    validRequests.push(now);
    limiter.requests = validRequests;
    rateLimiters.set(clientId, limiter);
    return true;
}

// Validate command to prevent injection - ENHANCED SECURITY with Windows support
function validateCommand(command) {
    // Normalize path separators for cross-platform compatibility
    const normalizedCommand = command.replace(/\\/g, '/');
    const originalCommand = command;

    // Check if command is in allowed list (check both normalized and original)
    if (!ALLOWED_COMMANDS.includes(normalizedCommand) && !ALLOWED_COMMANDS.includes(originalCommand)) {
        throw new Error(`Command not allowed: ${command}`);
    }

    // Strict validation: only alphanumeric, @, /, \, -, and _ (Windows paths allowed)
    const strictPattern = os.platform() === 'win32'
        ? /^[@a-zA-Z0-9\\/._:-]+$/  // Windows: allow backslash and colon
        : /^[@a-zA-Z0-9/_-]+$/;      // Unix: standard pattern

    if (!strictPattern.test(command)) {
        throw new Error('Command contains invalid characters');
    }

    // Check for dangerous patterns
    const dangerousPatterns = [
        /[;&|`$\n\r\t]/,  // Shell metacharacters
        /\.\./,           // Directory traversal
        /^-/,             // Options that could be misused
        /[\x00-\x1f\x7f-\x9f]/, // Control characters
        /[<>\"\'\\]/      // Additional dangerous chars
    ];

    for (const pattern of dangerousPatterns) {
        if (pattern.test(command)) {
            throw new Error('Command contains dangerous characters');
        }
    }
    
    return true;
}

// Validate arguments - ENHANCED SECURITY
function validateArgs(args) {
    if (!Array.isArray(args)) {
        throw new Error('Arguments must be an array');
    }

    // Limit number of arguments
    if (args.length > 10) {
        throw new Error('Too many arguments');
    }

    // Validate each argument
    for (const arg of args) {
        if (typeof arg !== 'string') {
            throw new Error('All arguments must be strings');
        }

        // Enhanced dangerous pattern checking
        const dangerousPatterns = [
            /[;&|`$\n\r\t]/,        // Shell metacharacters
            /\.\./,                 // Directory traversal
            /[\x00-\x1f\x7f-\x9f]/, // Control characters
            /^--no-sandbox/,        // Dangerous Chrome flag
            /^--disable-setuid/,    // Dangerous security flags
        ];

        for (const pattern of dangerousPatterns) {
            if (pattern.test(arg)) {
                throw new Error('Argument contains dangerous characters');
            }
        }

        // Limit argument length
        if (arg.length > 1000) {
            throw new Error('Argument too long');
        }
    }

    return true;
}

// Setup WebSocket connection handler
function setupConnectionHandler(wss) {
    wss.on('connection', (ws, req) => {
        const clientId = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        console.log(`[MCP Bridge] New WebSocket connection from ${clientId}`);
    
    let authenticated = false;
    let currentServerId = null;
    let mcpProcess = null;
    let messageBuffer = '';
    
    // Set connection timeout for authentication
    const authTimeout = setTimeout(() => {
        if (!authenticated) {
            console.log('Authentication timeout');
            ws.close(1008, 'Authentication timeout');
        }
    }, 5000); // 5 seconds to authenticate

    ws.on('message', (data) => {
        try {
            // Rate limiting
            if (!checkRateLimit(clientId, ws)) {
                return; // Rate limiter handles the response
            }
            
            // Limit message size
            if (data.length > 100000) { // 100KB limit
                throw new Error('Message too large');
            }
            
            const message = JSON.parse(data.toString());
            
            // Handle authentication first
            if (message.type === 'auth') {
                const authResult = handleAuthentication(message, clientId, ws);
                if (authResult.success) {
                    authenticated = true;
                    clearTimeout(authTimeout);
                    console.log(`[Auth] Client ${clientId} authenticated successfully`);
                } else {
                    console.warn(`[Auth] Authentication failed for ${clientId}: ${authResult.reason}`);
                    ws.close(1008, 'Authentication failed');
                }
                return;
            }
            
            // Require authentication for other operations
            if (!authenticated || !isAuthenticated(clientId)) {
                ws.send(JSON.stringify({
                    type: 'error',
                    error: 'Authentication required or expired'
                }));
                ws.close(1008, 'Authentication required');
                return;
            }

            switch (message.type) {
                case 'spawn':
                    handleSpawn(ws, message);
                    break;
                case 'mcp-message':
                    handleMCPMessage(ws, message);
                    break;
                default:
                    console.warn('Unknown message type:', message.type);
            }
        } catch (error) {
            console.error('Error handling message:', error);
            ws.send(JSON.stringify({
                type: 'error',
                error: error.message
            }));
        }
    });

    ws.on('close', () => {
        console.log(`[Connection] WebSocket closed for ${clientId}`);
        
        // Clean up authentication
        if (authenticatedClients.has(clientId)) {
            const authData = authenticatedClients.get(clientId);
            console.log(`[Auth] Session ended for ${clientId}, duration: ${Date.now() - authData.authenticatedAt}ms`);
            authenticatedClients.delete(clientId);
        }
        
        clearTimeout(authTimeout);
        
        // Graceful process cleanup
        if (mcpProcess) {
            console.log('[Process] Terminating MCP process gracefully');
            mcpProcess.kill('SIGTERM');
            
            // Force kill after timeout
            setTimeout(() => {
                if (!mcpProcess.killed) {
                    console.warn('[Process] Force killing MCP process');
                    mcpProcess.kill('SIGKILL');
                }
            }, 5000);
        }
    });
    
    ws.on('error', (error) => {
        console.error(`WebSocket error for ${clientId}:`, error);
    });

    function handleSpawn(ws, message) {
        const { serverId, command, args = [], env = {} } = message;
        
        // Validate inputs
        try {
            validateCommand(command);
            validateArgs(args);
            
            // Validate serverId
            if (typeof serverId !== 'string' || serverId.length > 100) {
                throw new Error('Invalid serverId');
            }
            
            // Sanitize environment variables
            const safeEnv = {};
            const allowedEnvKeys = ['NODE_ENV', 'PATH', 'HOME'];
            for (const key of allowedEnvKeys) {
                if (env[key] && typeof env[key] === 'string') {
                    safeEnv[key] = env[key];
                }
            }
            
            currentServerId = serverId;
            console.log(`Spawning MCP server: ${command} ${args.join(' ')}`);
        } catch (error) {
            console.error('Validation error:', error);
            ws.send(JSON.stringify({
                type: 'spawn-error',
                serverId,
                error: error.message
            }));
            return;
        }

        try {
            // Create minimal environment for security
            const safeEnv = {
                PATH: process.env.PATH || '',
                HOME: process.env.HOME || '',
                USERPROFILE: process.env.USERPROFILE || '',
                NODE_ENV: 'production',
                // Only pass whitelisted environment variables
                LANG: process.env.LANG || 'en_US.UTF-8',
                TMP: process.env.TMP || os.tmpdir(),
                TEMP: process.env.TEMP || os.tmpdir()
            };

            // Add Windows-specific env vars if on Windows
            if (os.platform() === 'win32') {
                const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows';

                // Validate path exists
                if (fs.existsSync(systemRoot)) {
                    safeEnv.SystemRoot = systemRoot;
                    safeEnv.COMSPEC = process.env.COMSPEC || path.join(systemRoot, 'System32', 'cmd.exe');
                    safeEnv.windir = systemRoot;
                } else {
                    console.warn('[Security] Windows system paths not found, using defaults');
                    safeEnv.SystemRoot = 'C:\\Windows';
                    safeEnv.COMSPEC = 'C:\\Windows\\System32\\cmd.exe';
                    safeEnv.windir = 'C:\\Windows';
                }

                safeEnv.PATHEXT = process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD;.VBS;.JS;.WS;.MSC';
            }

            // Spawn the MCP server process with restricted environment and resource limits
            mcpProcess = spawn(command, args, {
                env: safeEnv,
                stdio: ['pipe', 'pipe', 'pipe'],
                shell: false, // Prevent shell injection
                windowsHide: true, // Hide console on Windows
                detached: false,   // Ensure process is tied to parent
                // SECURITY: Add resource limits
                maxBuffer: 10 * 1024 * 1024, // 10MB max buffer for stdout/stderr
                timeout: 300000, // 5 minutes max execution time
            });

            connections.set(serverId, {
                ws,
                process: mcpProcess,
                buffer: ''
            });

            // Handle stdout (MCP messages)
            mcpProcess.stdout.on('data', (data) => {
                messageBuffer += data.toString();

                // Try to parse complete JSON-RPC messages
                const lines = messageBuffer.split('\n');
                messageBuffer = lines.pop(); // Keep incomplete line

                for (const line of lines) {
                    if (line.trim()) {
                        try {
                            const mcpMessage = JSON.parse(line);
                            ws.send(JSON.stringify({
                                type: 'mcp-message',
                                serverId,
                                message: mcpMessage
                            }));
                        } catch (e) {
                            // Not valid JSON, might be a log message
                            console.log(`[${serverId}]`, line);
                        }
                    }
                }
            });

            // Handle stderr (logs/errors)
            mcpProcess.stderr.on('data', (data) => {
                console.error(`[${serverId}:stderr]`, data.toString());
                ws.send(JSON.stringify({
                    type: 'log',
                    serverId,
                    level: 'error',
                    message: data.toString()
                }));
            });

            // Handle process exit
            mcpProcess.on('exit', (code, signal) => {
                console.log(`MCP process exited: code=${code}, signal=${signal}`);
                connections.delete(serverId);
                ws.send(JSON.stringify({
                    type: 'process-exit',
                    serverId,
                    code,
                    signal
                }));
            });
            
            // Set resource limits
            if (mcpProcess.pid) {
                // Timeout to prevent hanging processes
                setTimeout(() => {
                    if (mcpProcess && !mcpProcess.killed) {
                        console.log('Process timeout, killing...');
                        mcpProcess.kill('SIGKILL');
                    }
                }, 300000); // 5 minutes max runtime
            }

            // Send spawn success
            ws.send(JSON.stringify({
                type: 'spawn-success',
                serverId
            }));

        } catch (error) {
            console.error('Failed to spawn MCP server:', error);
            ws.send(JSON.stringify({
                type: 'spawn-error',
                serverId,
                error: error.message
            }));
        }
    }

    function handleMCPMessage(ws, message) {
        if (!mcpProcess) {
            ws.send(JSON.stringify({
                type: 'error',
                error: 'No MCP process running'
            }));
            return;
        }

        // Validate message structure
        if (!message.message || typeof message.message !== 'object') {
            ws.send(JSON.stringify({
                type: 'error',
                error: 'Invalid message format'
            }));
            return;
        }
        
        // Limit message size
        const mcpMessage = message.message;
        const messageStr = JSON.stringify(mcpMessage);
        if (messageStr.length > 50000) { // 50KB limit for individual messages
            ws.send(JSON.stringify({
                type: 'error',
                error: 'Message too large'
            }));
            return;
        }
        
        try {
            mcpProcess.stdin.write(messageStr + '\n');
        } catch (error) {
            console.error('Error writing to MCP process:', error);
            ws.send(JSON.stringify({
                type: 'error',
                error: 'Failed to send message to MCP process'
            }));
        }
    }
    });
}

// Enhanced cleanup function
function cleanup() {
    console.log('[Cleanup] Shutting down server resources...');
    
    // Kill all MCP processes gracefully
    const processCleanupPromises = [];
    for (const [serverId, connection] of connections) {
        console.log(`[Cleanup] Terminating MCP process for ${serverId}`);
        
        const cleanupPromise = new Promise((resolve) => {
            try {
                if (connection.process && !connection.process.killed) {
                    connection.process.kill('SIGTERM');
                    
                    // Give it time to shut down gracefully
                    const forceKillTimer = setTimeout(() => {
                        if (!connection.process.killed) {
                            console.warn(`[Cleanup] Force killing process ${serverId}`);
                            connection.process.kill('SIGKILL');
                        }
                        resolve();
                    }, 3000);
                    
                    connection.process.on('exit', () => {
                        clearTimeout(forceKillTimer);
                        resolve();
                    });
                } else {
                    resolve();
                }
            } catch (error) {
                console.error(`[Cleanup] Error killing process ${serverId}:`, error);
                resolve();
            }
        });
        
        processCleanupPromises.push(cleanupPromise);
    }
    
    // Wait for all processes to terminate
    Promise.all(processCleanupPromises).then(() => {
        console.log('[Cleanup] All MCP processes terminated');
    }).catch((error) => {
        console.error('[Cleanup] Error during process cleanup:', error);
    });
    
    // Clear all data structures
    connections.clear();
    rateLimiters.clear();
    authenticatedClients.clear();
    failedAttempts.clear();
    
    console.log('[Cleanup] Server cleanup completed');
}

// Graceful shutdown handlers
process.on('SIGINT', () => {
    console.log('\n[Shutdown] SIGINT received, shutting down MCP Bridge Server...');
    gracefulShutdown('SIGINT');
});

process.on('SIGTERM', () => {
    console.log('[Shutdown] SIGTERM received, shutting down MCP Bridge Server...');
    gracefulShutdown('SIGTERM');
});

function gracefulShutdown(signal) {
    console.log(`[Shutdown] Initiating graceful shutdown (${signal})...`);
    
    // Stop accepting new connections
    wss.close(() => {
        console.log('[Shutdown] WebSocket server stopped accepting connections');
    });
    
    // Cleanup resources
    cleanup();
    
    // Give cleanup time to complete
    setTimeout(() => {
        console.log('[Shutdown] Server shutdown completed');
        process.exit(0);
    }, 5000);
}

// Handle uncaught exceptions and rejections
process.on('uncaughtException', (error) => {
    console.error('[Error] Uncaught exception:', error);
    cleanup();
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('[Error] Unhandled promise rejection at:', promise, 'reason:', reason);
    // Don't exit on unhandled rejections in production
    if (process.env.NODE_ENV === 'development') {
        cleanup();
        process.exit(1);
    }
});

// Periodic cleanup of expired sessions and rate limiters
setInterval(() => {
    const now = Date.now();
    
    // Clean expired sessions
    for (const [clientId, authData] of authenticatedClients) {
        if (now > authData.expiresAt) {
            authenticatedClients.delete(clientId);
            console.log(`[Cleanup] Expired session cleaned for ${clientId}`);
        }
    }
    
    // Clean old failed attempts
    for (const [clientId, attempts] of failedAttempts) {
        if (now - attempts.lastAttempt > SECURITY_CONFIG.LOCKOUT_DURATION) {
            failedAttempts.delete(clientId);
        }
    }
    
    // Clean old rate limit data
    for (const [clientId, limiter] of rateLimiters) {
        if (now - limiter.lastViolation > SECURITY_CONFIG.RATE_LIMIT_WINDOW * 10) {
            rateLimiters.delete(clientId);
        }
    }
}, 5 * 60 * 1000); // Every 5 minutes

console.log('MCP Bridge Server ready');
console.log('======================================');
console.log('SECURITY: Authentication required');
console.log('Token has been generated securely');
console.log('Configure your client with the MCP_AUTH_TOKEN environment variable');
console.log('======================================');
console.log('Available MCP servers can be installed with:');
console.log('  npm install -g @modelcontextprotocol/server-filesystem');
console.log('  npm install -g @modelcontextprotocol/server-github');
console.log('  npm install -g @modelcontextprotocol/server-postgres');
console.log('  npm install -g @modelcontextprotocol/server-slack');
console.log('  npm install -g @modelcontextprotocol/server-gdrive');
console.log('  npm install -g @modelcontextprotocol/server-memory');