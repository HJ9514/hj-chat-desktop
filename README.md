# HJ Chat - Modular AI Chat Application

## 🚀 Final Production App

A clean, modern, and fully-featured AI chat application with modular architecture.

### ✨ Features

- **AI Chat** with Gemma 3 and Qwen 2.5 models
- **Custom Instructions** (Gems) - Create and manage custom AI personalities
- **MCP Connectors** - Model Context Protocol integration like Claude Desktop
- **Dark/Light/System Themes** with smooth transitions
- **Auto-save & Recovery** for chat sessions
- **File Attachments** for context sharing
- **Voice Input** support
- **Keyboard Shortcuts** for power users
- **Memory Leak Prevention** with comprehensive cleanup system
- **Responsive Design** with no-border aesthetic

### 📁 Clean Architecture

```
ollama_modular/
├── index.html                 # Main entry point
├── styles-consolidated.css    # All styles in one file
├── core/                      # Core modules (app, config, storage, etc.)
├── ui/                        # UI components (sidebar, messages, input)
├── features/                  # Features (chat, gems, mcp, theme)
├── services/                  # API service with auto-reconnect
├── enhancements/              # Audio, keyboard, performance, etc.
└── utils/                     # Helper functions
```

### 🎯 Key Improvements

1. **Security**: XSS vulnerabilities fixed, proper input sanitization
2. **Performance**: Memory leak prevention, cleanup handlers
3. **Reliability**: Auto-reconnect, health monitoring
4. **UX**: Visual indicators for active instructions, smooth animations
5. **Storage**: Unified `hj_chat_` prefix for all localStorage

### 🚦 Running the App

```bash
# Start Ollama service (already running)
~/bin/ollama serve

# Start web server
python3 -m http.server 8080

# Open in browser
http://localhost:8080/ollama_modular/
```

### 🎨 Custom Instructions

1. Click **+** next to "Custom Instructions"
2. Fill in:
   - **Name**: e.g., "Code Expert"
   - **Icon**: e.g., "💻"
   - **System Prompt**: Define behavior
3. Click to activate (visual indicators show active state)
4. All messages use that instruction until deactivated

### ⌨️ Keyboard Shortcuts

- `Ctrl+N` - New chat
- `Ctrl+Enter` - Send message
- `Ctrl+B` - Toggle sidebar
- `Ctrl+K` - Focus search
- `Ctrl+/` - Show all shortcuts

### 🔌 MCP Integration

Enhanced MCP system like Claude Desktop with:
- Server management UI
- Tool discovery
- Resource access
- Configuration persistence

### 🧹 Clean & Production Ready

- All test files removed
- Old versions deleted
- Debug code eliminated
- Production optimized
- Memory efficient

### 🔒 Security

HJ Chat implements comprehensive security measures:

- **Electron Security**: Context isolation, sandbox enabled (with WSL exception), no remote module
- **Input Validation**: Whitelist-based command validation, shell injection prevention
- **XSS Protection**: DOMPurify sanitization, Content Security Policy headers
- **Authentication**: Token-based auth with rate limiting and lockout protection
- **Encryption**: AES-256-GCM for sensitive data with non-extractable keys
- **Process Security**: Minimal environment variables, resource limits, timeout enforcement
- **Secret Scanning**: Pre-commit hooks prevent accidental credential commits

#### ⚠️ WSL Security Notice

**Important**: When running HJ Chat Desktop in WSL (Windows Subsystem for Linux):

- **Sandbox is disabled** for Electron compatibility
- This **reduces security isolation** between processes
- **Risk**: Lower protection against malicious code execution
- **Mitigation**: Only use in trusted environments
- **Recommendation**: Use native Windows or Linux installations for production

**Why this happens**: Electron's sandbox feature requires kernel-level features that WSL doesn't fully support. The app automatically detects WSL and disables the sandbox to prevent crashes.

**What you can do**:
1. Use native Windows installation (recommended for production)
2. Run in a native Linux environment
3. If using WSL, ensure you're only processing trusted content
4. Keep your system and all dependencies updated

**Detection**: The app logs a security warning when running in WSL:
```
[Security] Running in WSL - sandbox disabled for compatibility
```

For more details, see `COMPREHENSIVE-AUDIT-REPORT-20251003.md`

### 🧪 Testing

Run security tests:
```bash
npm test
npm run test:security
```

---

**Version**: 2.0.0
**Date**: October 3, 2025
**Status**: Production Ready (Security Hardened)