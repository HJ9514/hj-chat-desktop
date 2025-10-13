/**
 * UI Components Test Suite
 * Tests all buttons, toggles, inputs, and UI elements
 */

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

describe('UI Components Tests', () => {
    let htmlContent;

    beforeEach(() => {
        // Load index.html
        const htmlPath = path.join(__dirname, '..', 'index.html');
        htmlContent = fs.readFileSync(htmlPath, 'utf-8');
    });

    describe('Button Elements', () => {
        it('should have new chat button', () => {
            assert.ok(htmlContent.includes('id="newChatBtn"'));
        });

        it('should have select all chats button', () => {
            assert.ok(htmlContent.includes('id="selectAllChatsBtn"'));
        });

        it('should have export selected chats button', () => {
            assert.ok(htmlContent.includes('id="exportSelectedChatsBtn"'));
        });

        it('should have delete selected chats button', () => {
            assert.ok(htmlContent.includes('id="deleteSelectedChatsBtn"'));
        });

        it('should have sidebar toggle button', () => {
            assert.ok(htmlContent.includes('id="sidebarToggle"'));
        });

        it('should have select all messages button', () => {
            assert.ok(htmlContent.includes('id="selectAllBtn"'));
        });

        it('should have clear chat button', () => {
            assert.ok(htmlContent.includes('id="clearChatBtn"'));
        });

        it('should have export chat button', () => {
            assert.ok(htmlContent.includes('id="exportChatBtn"'));
        });

        it('should have theme toggle button', () => {
            assert.ok(htmlContent.includes('id="themeToggle"'));
        });

        it('should have settings button', () => {
            assert.ok(htmlContent.includes('id="settingsBtn"'));
        });

        it('should have send button', () => {
            assert.ok(htmlContent.includes('id="sendBtn"'));
        });

        it('should have attach file button', () => {
            assert.ok(htmlContent.includes('id="attachBtn"'));
        });

        it('should have voice input button', () => {
            assert.ok(htmlContent.includes('id="voiceBtn"'));
        });

        it('should have MCP toolbox button', () => {
            assert.ok(htmlContent.includes('id="mcpToolboxBtn"'));
        });

        it('should have MCP toggle button', () => {
            assert.ok(htmlContent.includes('id="mcpToggle"'));
        });

        it('should have install Ollama button', () => {
            assert.ok(htmlContent.includes('id="installOllamaBtn"'));
        });

        it('should have gems add button', () => {
            assert.ok(htmlContent.includes('id="gemsAddBtn"'));
        });

        it('should have test Ollama button', () => {
            assert.ok(htmlContent.includes('id="testOllamaBtn"'));
        });

        it('should have test OpenAI button', () => {
            assert.ok(htmlContent.includes('id="testOpenAIBtn"'));
        });

        it('should have test Anthropic button', () => {
            assert.ok(htmlContent.includes('id="testAnthropicBtn"'));
        });

        it('should have test Gemini button', () => {
            assert.ok(htmlContent.includes('id="testGeminiBtn"'));
        });

        it('should have settings close button', () => {
            assert.ok(htmlContent.includes('id="settingsClose"'));
        });

        it('should have MCP close button', () => {
            assert.ok(htmlContent.includes('id="mcpClose"'));
        });
    });

    describe('Toggle/Checkbox Elements', () => {
        it('should have auto-save chats toggle', () => {
            assert.ok(htmlContent.includes('id="autoSaveChats"'));
            assert.ok(htmlContent.includes('type="checkbox"'));
        });

        it('should have compact mode toggle', () => {
            assert.ok(htmlContent.includes('id="compactMode"'));
        });

        it('should have show timestamps toggle', () => {
            assert.ok(htmlContent.includes('id="showTimestamps"'));
        });
    });

    describe('Select/Dropdown Elements', () => {
        it('should have unified model select', () => {
            assert.ok(htmlContent.includes('id="unifiedModelSelect"'));
        });

        it('should have Ollama models optgroup', () => {
            assert.ok(htmlContent.includes('Ollama (Local'));
            assert.ok(htmlContent.includes('ollama:tinyllama'));
            assert.ok(htmlContent.includes('ollama:gemma2:2b'));
            assert.ok(htmlContent.includes('ollama:llama2'));
            assert.ok(htmlContent.includes('ollama:mistral'));
        });

        it('should have Gemini models optgroup', () => {
            assert.ok(htmlContent.includes('Google Gemini'));
            assert.ok(htmlContent.includes('gemini:gemini-1.5-flash'));
            assert.ok(htmlContent.includes('gemini:gemini-pro'));
            assert.ok(htmlContent.includes('gemini:gemini-1.5-pro'));
        });

        it('should have OpenAI models optgroup', () => {
            assert.ok(htmlContent.includes('OpenAI'));
            assert.ok(htmlContent.includes('openai:gpt-4o'));
            assert.ok(htmlContent.includes('openai:gpt-4o-mini'));
            assert.ok(htmlContent.includes('openai:gpt-4-turbo'));
            assert.ok(htmlContent.includes('openai:gpt-3.5-turbo'));
        });

        it('should have Anthropic models optgroup', () => {
            assert.ok(htmlContent.includes('Claude/Anthropic'));
            assert.ok(htmlContent.includes('anthropic:claude-3-5-sonnet'));
            assert.ok(htmlContent.includes('anthropic:claude-3-opus'));
            assert.ok(htmlContent.includes('anthropic:claude-3-haiku'));
        });

        it('should have theme select', () => {
            assert.ok(htmlContent.includes('id="themeSelect"'));
            assert.ok(htmlContent.includes('value="dark"'));
            assert.ok(htmlContent.includes('value="light"'));
            assert.ok(htmlContent.includes('value="system"'));
        });

        it('should have max file size select', () => {
            assert.ok(htmlContent.includes('id="maxFileSize"'));
            assert.ok(htmlContent.includes('value="5"'));
            assert.ok(htmlContent.includes('value="10"'));
            assert.ok(htmlContent.includes('value="25"'));
            assert.ok(htmlContent.includes('value="50"'));
        });
    });

    describe('Input Elements', () => {
        it('should have user input textarea', () => {
            assert.ok(htmlContent.includes('id="userInput"'));
            assert.ok(htmlContent.includes('class="user-input"'));
        });

        it('should have Ollama URL input', () => {
            assert.ok(htmlContent.includes('id="ollamaUrl"'));
        });

        it('should have OpenAI API key input', () => {
            assert.ok(htmlContent.includes('id="openaiKey"'));
            assert.ok(htmlContent.includes('type="password"'));
        });

        it('should have Anthropic API key input', () => {
            assert.ok(htmlContent.includes('id="anthropicKey"'));
            assert.ok(htmlContent.includes('type="password"'));
        });

        it('should have Gemini API key input', () => {
            assert.ok(htmlContent.includes('id="geminiKey"'));
            assert.ok(htmlContent.includes('type="password"'));
        });

        it('should have file input', () => {
            assert.ok(htmlContent.includes('id="fileInput"'));
            assert.ok(htmlContent.includes('type="file"'));
            assert.ok(htmlContent.includes('multiple'));
        });
    });

    describe('Container Elements', () => {
        it('should have status bar', () => {
            assert.ok(htmlContent.includes('id="statusBar"'));
        });

        it('should have sidebar', () => {
            assert.ok(htmlContent.includes('id="sidebar"'));
        });

        it('should have chat area', () => {
            assert.ok(htmlContent.includes('id="chatArea"'));
        });

        it('should have chat list', () => {
            assert.ok(htmlContent.includes('id="chatList"'));
        });

        it('should have gems list', () => {
            assert.ok(htmlContent.includes('id="gemsList"'));
        });

        it('should have MCP panel', () => {
            assert.ok(htmlContent.includes('id="mcpPanel"'));
        });

        it('should have settings modal', () => {
            assert.ok(htmlContent.includes('id="settingsModal"'));
        });

        it('should have attached files container', () => {
            assert.ok(htmlContent.includes('id="attachedFiles"'));
        });
    });

    describe('Accessibility Attributes', () => {
        it('should have ARIA labels on buttons', () => {
            assert.ok(htmlContent.includes('aria-label="Toggle sidebar"'));
            assert.ok(htmlContent.includes('aria-label="Select all messages"'));
            assert.ok(htmlContent.includes('aria-label="Clear chat history"'));
            assert.ok(htmlContent.includes('aria-label="Export chat to file"'));
        });

        it('should have ARIA roles', () => {
            assert.ok(htmlContent.includes('role="application"'));
            assert.ok(htmlContent.includes('role="navigation"'));
            assert.ok(htmlContent.includes('role="main"'));
            assert.ok(htmlContent.includes('role="banner"'));
            assert.ok(htmlContent.includes('role="status"'));
        });

        it('should have ARIA live regions', () => {
            assert.ok(htmlContent.includes('aria-live="polite"'));
        });
    });

    describe('Security Headers', () => {
        it('should have CSP header', () => {
            assert.ok(htmlContent.includes('Content-Security-Policy'));
        });

        it('should have X-Frame-Options', () => {
            assert.ok(htmlContent.includes('X-Frame-Options'));
        });

        it('should have X-Content-Type-Options', () => {
            assert.ok(htmlContent.includes('X-Content-Type-Options'));
        });

        it('should have X-XSS-Protection', () => {
            assert.ok(htmlContent.includes('X-XSS-Protection'));
        });
    });

    describe('Settings Sections', () => {
        it('should have General settings panel', () => {
            assert.ok(htmlContent.includes('id="panel-general"'));
        });

        it('should have Appearance settings panel', () => {
            assert.ok(htmlContent.includes('id="panel-appearance"'));
        });

        it('should have API Keys settings panel', () => {
            assert.ok(htmlContent.includes('id="panel-api-keys"'));
        });

        it('should have MCP Servers settings panel', () => {
            assert.ok(htmlContent.includes('data-section="mcp-servers"'));
        });

        it('should have Advanced settings panel', () => {
            assert.ok(htmlContent.includes('data-section="advanced"'));
        });
    });
});

console.log('✓ UI Components tests loaded');
