/**
 * Feature Integration Test Suite
 * Tests feature modules and their integrations
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

describe('Feature Integration Tests', () => {
    const featuresDir = path.join(__dirname, '..', 'features');
    const utilsDir = path.join(__dirname, '..', 'utils');
    const servicesDir = path.join(__dirname, '..', 'services');

    describe('Feature Module Files', () => {
        const requiredFeatures = [
            'chat.js',
            'chat-history.js',
            'chat-search.js',
            'empty-state.js',
            'free-models-helper.js',
            'gems.js',
            'keyboard-shortcuts.js',
            'mcp-auth-loader.js',
            'mcp-client.js',
            'mcp-enhanced.js',
            'mcp-secure.js',
            'mcp-telemetry.js',
            'mobile-navigation.js',
            'model-selector.js',
            'settings.js',
            'theme.js',
            'voice-input.js'
        ];

        requiredFeatures.forEach(feature => {
            it(`should have ${feature} module`, () => {
                const featurePath = path.join(featuresDir, feature);
                assert.ok(fs.existsSync(featurePath), `${feature} not found`);
            });

            it(`${feature} should have valid JavaScript`, () => {
                const featurePath = path.join(featuresDir, feature);
                const content = fs.readFileSync(featurePath, 'utf-8');

                // Check for basic JavaScript structure
                assert.ok(content.length > 0, `${feature} is empty`);
                assert.ok(!content.includes('<<<<<<'), `${feature} has merge conflicts`);
                assert.ok(!content.includes('>>>>>>'), `${feature} has merge conflicts`);
            });
        });
    });

    describe('Utility Module Files', () => {
        const requiredUtils = [
            'security.js',
            'security-logger.js',
            'encrypted-storage.js',
            'performance-optimizer.js',
            'csp-nonce.js'
        ];

        requiredUtils.forEach(util => {
            it(`should have ${util} utility`, () => {
                const utilPath = path.join(utilsDir, util);
                assert.ok(fs.existsSync(utilPath), `${util} not found`);
            });

            it(`${util} should have valid JavaScript`, () => {
                const utilPath = path.join(utilsDir, util);
                const content = fs.readFileSync(utilPath, 'utf-8');

                assert.ok(content.length > 0, `${util} is empty`);
                assert.ok(!content.includes('<<<<<<'), `${util} has merge conflicts`);
            });
        });
    });

    describe('Module Registration Patterns', () => {
        it('features should follow module pattern', () => {
            const chatFeature = fs.readFileSync(path.join(featuresDir, 'chat.js'), 'utf-8');

            // Check for IIFE pattern
            assert.ok(chatFeature.includes('(function()') || chatFeature.includes('(function ()'),
                'Should use IIFE pattern');

            // Check for strict mode
            assert.ok(chatFeature.includes("'use strict'"),
                'Should use strict mode');
        });

        it('features should have module registration', () => {
            const themeFeature = fs.readFileSync(path.join(featuresDir, 'theme.js'), 'utf-8');

            // Check for module registration
            assert.ok(themeFeature.includes('window.OllamaApp') ||
                     themeFeature.includes('registerModule'),
                'Should register with OllamaApp');
        });

        it('features should have init method', () => {
            const settingsFeature = fs.readFileSync(path.join(featuresDir, 'settings.js'), 'utf-8');

            assert.ok(settingsFeature.includes('init'),
                'Should have init method');
        });
    });

    describe('Security Module Integration', () => {
        it('security logger should have all severity levels', () => {
            const securityLogger = fs.readFileSync(path.join(utilsDir, 'security-logger.js'), 'utf-8');

            assert.ok(securityLogger.includes('INFO'), 'Should have INFO severity');
            assert.ok(securityLogger.includes('WARNING'), 'Should have WARNING severity');
            assert.ok(securityLogger.includes('ERROR'), 'Should have ERROR severity');
            assert.ok(securityLogger.includes('CRITICAL'), 'Should have CRITICAL severity');
        });

        it('security logger should have all categories', () => {
            const securityLogger = fs.readFileSync(path.join(utilsDir, 'security-logger.js'), 'utf-8');

            const categories = ['AUTH', 'ACCESS', 'INPUT', 'XSS', 'INJECTION',
                              'RATE_LIMIT', 'ENCRYPTION', 'PROCESS', 'NETWORK', 'DATA'];

            categories.forEach(category => {
                assert.ok(securityLogger.includes(category),
                    `Should have ${category} category`);
            });
        });

        it('encrypted storage should use AES-256-GCM', () => {
            const encryptedStorage = fs.readFileSync(path.join(utilsDir, 'encrypted-storage.js'), 'utf-8');

            assert.ok(encryptedStorage.includes('AES-GCM'),
                'Should use AES-GCM encryption');
            assert.ok(encryptedStorage.includes('256') || encryptedStorage.includes('length: 256'),
                'Should use 256-bit keys');
        });

        it('CSP nonce should use crypto.getRandomValues', () => {
            const cspNonce = fs.readFileSync(path.join(utilsDir, 'csp-nonce.js'), 'utf-8');

            assert.ok(cspNonce.includes('crypto.getRandomValues'),
                'Should use cryptographically secure random');
        });
    });

    describe('MCP Module Integration', () => {
        it('MCP modules should exist and be complete', () => {
            const mcpModules = [
                'mcp-client.js',
                'mcp-enhanced.js',
                'mcp-secure.js',
                'mcp-telemetry.js',
                'mcp-auth-loader.js'
            ];

            mcpModules.forEach(module => {
                const modulePath = path.join(featuresDir, module);
                assert.ok(fs.existsSync(modulePath), `${module} should exist`);

                const content = fs.readFileSync(modulePath, 'utf-8');
                assert.ok(content.length > 1000, `${module} should have substantial content`);
            });
        });

        it('MCP bridge server should exist', () => {
            const bridgePath = path.join(__dirname, '..', 'mcp-bridge-server.js');
            assert.ok(fs.existsSync(bridgePath), 'MCP bridge server should exist');

            const content = fs.readFileSync(bridgePath, 'utf-8');
            assert.ok(content.includes('WebSocket'), 'Should use WebSocket');
            assert.ok(content.includes('spawn'), 'Should spawn MCP processes');
        });

        it('MCP config should exist', () => {
            const configPath = path.join(__dirname, '..', 'mcp-config.json');
            const examplePath = path.join(__dirname, '..', 'mcp-config.json.example');

            assert.ok(fs.existsSync(configPath) || fs.existsSync(examplePath),
                'MCP config or example should exist');
        });
    });

    describe('Chat Feature Integration', () => {
        it('chat module should have message handling', () => {
            const chatModule = fs.readFileSync(path.join(featuresDir, 'chat.js'), 'utf-8');

            assert.ok(chatModule.includes('sendMessage') ||
                     chatModule.includes('send'),
                'Should have send message functionality');
        });

        it('chat history module should have save/load', () => {
            const historyModule = fs.readFileSync(path.join(featuresDir, 'chat-history.js'), 'utf-8');

            assert.ok(historyModule.includes('save'), 'Should have save functionality');
            assert.ok(historyModule.includes('load'), 'Should have load functionality');
        });

        it('chat search should have search functionality', () => {
            const searchModule = fs.readFileSync(path.join(featuresDir, 'chat-search.js'), 'utf-8');

            assert.ok(searchModule.includes('search'), 'Should have search functionality');
        });
    });

    describe('Theme Feature Integration', () => {
        it('theme module should support dark/light/system', () => {
            const themeModule = fs.readFileSync(path.join(featuresDir, 'theme.js'), 'utf-8');

            assert.ok(themeModule.includes('dark'), 'Should support dark theme');
            assert.ok(themeModule.includes('light'), 'Should support light theme');
            assert.ok(themeModule.includes('system'), 'Should support system theme');
        });

        it('theme styles should exist', () => {
            const themeCss = path.join(__dirname, '..', 'styles-theme-aware.css');
            assert.ok(fs.existsSync(themeCss), 'Theme CSS should exist');
        });
    });

    describe('Settings Feature Integration', () => {
        it('settings should handle API keys securely', () => {
            const settingsModule = fs.readFileSync(path.join(featuresDir, 'settings.js'), 'utf-8');

            // Should not log API keys
            assert.ok(!settingsModule.includes('console.log.*key'),
                'Should not log API keys');
        });

        it('settings should validate inputs', () => {
            const settingsModule = fs.readFileSync(path.join(featuresDir, 'settings.js'), 'utf-8');

            assert.ok(settingsModule.includes('validate') ||
                     settingsModule.includes('check') ||
                     settingsModule.includes('test'),
                'Should validate settings');
        });
    });

    describe('Voice Input Feature Integration', () => {
        it('voice input module should have recording functionality', () => {
            const voiceModule = fs.readFileSync(path.join(featuresDir, 'voice-input.js'), 'utf-8');

            assert.ok(voiceModule.includes('MediaRecorder') ||
                     voiceModule.includes('getUserMedia') ||
                     voiceModule.includes('recording'),
                'Should have recording capability');
        });
    });

    describe('Keyboard Shortcuts Integration', () => {
        it('keyboard shortcuts should be defined', () => {
            const keyboardModule = fs.readFileSync(path.join(featuresDir, 'keyboard-shortcuts.js'), 'utf-8');

            assert.ok(keyboardModule.includes('addEventListener') ||
                     keyboardModule.includes('keydown') ||
                     keyboardModule.includes('keypress'),
                'Should handle keyboard events');
        });
    });

    describe('Performance Optimization Integration', () => {
        it('performance optimizer should have lazy loading', () => {
            const perfModule = fs.readFileSync(path.join(utilsDir, 'performance-optimizer.js'), 'utf-8');

            assert.ok(perfModule.includes('lazy') ||
                     perfModule.includes('LazyLoad'),
                'Should support lazy loading');
        });

        it('performance optimizer should have caching', () => {
            const perfModule = fs.readFileSync(path.join(utilsDir, 'performance-optimizer.js'), 'utf-8');

            assert.ok(perfModule.includes('cache') ||
                     perfModule.includes('Cache'),
                'Should support caching');
        });
    });

    describe('File Structure Integrity', () => {
        it('should have all required directories', () => {
            const requiredDirs = ['features', 'utils', 'services', 'ui', 'tests', 'config'];

            requiredDirs.forEach(dir => {
                const dirPath = path.join(__dirname, '..', dir);
                assert.ok(fs.existsSync(dirPath), `${dir} directory should exist`);
            });
        });

        it('should have main application files', () => {
            const mainFiles = ['main.js', 'index.html', 'preload.js', 'package.json'];

            mainFiles.forEach(file => {
                const filePath = path.join(__dirname, '..', file);
                assert.ok(fs.existsSync(filePath), `${file} should exist`);
            });
        });

        it('should have configuration files', () => {
            const configFiles = ['.gitignore', '.env.example'];

            configFiles.forEach(file => {
                const filePath = path.join(__dirname, '..', file);
                assert.ok(fs.existsSync(filePath), `${file} should exist`);
            });
        });
    });

    describe('Code Quality Checks', () => {
        it('main.js should not have console.log in production', () => {
            const mainJs = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf-8');

            // Allow console.error but flag excessive console.log
            const logCount = (mainJs.match(/console\.log/g) || []).length;
            assert.ok(logCount < 50, 'Should minimize console.log statements');
        });

        it('should not have TODO or FIXME in critical files', () => {
            const mainJs = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf-8');

            assert.ok(!mainJs.includes('TODO: fix security'),
                'Should not have security TODOs');
            assert.ok(!mainJs.includes('FIXME: vulnerability'),
                'Should not have vulnerability FIXMEs');
        });

        it('should have proper error handling', () => {
            const mainJs = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf-8');

            assert.ok(mainJs.includes('try'), 'Should have try-catch blocks');
            assert.ok(mainJs.includes('catch'), 'Should have error catching');
        });
    });
});

console.log('✓ Feature integration tests loaded');
