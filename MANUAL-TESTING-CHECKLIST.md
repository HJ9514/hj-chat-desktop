# Manual Testing Checklist
**Application:** HJ Chat Desktop v2.0.0
**Date:** October 3, 2025

## Pre-Testing Setup
- [ ] Close all running instances of the application
- [ ] Clear application cache/data if needed
- [ ] Ensure Ollama is installed (if testing local models)
- [ ] Have test API keys ready (OpenAI, Anthropic, Gemini)
- [ ] Prepare test files for attachment (images, PDFs, text files)
- [ ] Note your system specs (OS, RAM, screen resolution)

---

## 1. Application Launch & Initialization

### First Launch
- [ ] Application launches without errors
- [ ] Window appears within 3 seconds
- [ ] All UI elements load properly
- [ ] No console errors in DevTools (Ctrl+Shift+I)
- [ ] Status bar shows "Ready" or similar
- [ ] Module count shows 25/25 or similar

### Subsequent Launches
- [ ] Application remembers window size/position
- [ ] Previous settings are restored
- [ ] Chat history is loaded
- [ ] Theme preference is maintained

**Notes:**
```
Launch time: ___ seconds
Initial memory usage: ___ MB
```

---

## 2. UI Component Testing

### Sidebar - Chat Management
- [ ] Sidebar is visible on launch
- [ ] Can toggle sidebar visibility
- [ ] New Chat button (+) works
- [ ] Select All Chats button works
- [ ] Export Selected Chats button works
- [ ] Delete Selected Chats button works and shows confirmation
- [ ] Chat list displays properly
- [ ] Clicking a chat loads its history
- [ ] Active chat is highlighted

### Sidebar - Custom Instructions (Gems)
- [ ] Gems section is visible
- [ ] Add Gem button (+) works
- [ ] Can create a new gem
- [ ] Can edit existing gem
- [ ] Can delete gem (with confirmation)
- [ ] Can apply gem to current chat
- [ ] Gems persist after restart

### Sidebar - MCP Toggle
- [ ] MCP toggle button is visible
- [ ] Badge shows correct server count
- [ ] Clicking toggle opens MCP panel

### Header Buttons
- [ ] Sidebar toggle (☰) works
- [ ] Model selector dropdown works
- [ ] "Get FREE Models" button works
- [ ] Select All Messages (⊞) button works
- [ ] Clear Chat (✕) button works with confirmation
- [ ] Export Chat (↓) button works
- [ ] Theme toggle (◑) button works
- [ ] Settings (⚙) button opens settings modal

### Input Area
- [ ] Text input field is responsive
- [ ] Textarea auto-grows with content
- [ ] Attach button (📎) opens file dialog
- [ ] Voice button (🎤) starts recording
- [ ] MCP Toolbox button (🔧) works
- [ ] Send button (➤) sends message
- [ ] Enter key sends message
- [ ] Shift+Enter creates new line

---

## 3. Model Selection Testing

### Ollama Models (Local)
- [ ] TinyLlama selectable
- [ ] Gemma 2B selectable
- [ ] Llama 2 selectable
- [ ] Mistral selectable
- [ ] Shows "Ollama not found" if not installed
- [ ] Model indicator shows "FREE" tag

### Google Gemini Models
- [ ] Gemini 1.5 Flash selectable
- [ ] Gemini Pro selectable
- [ ] Gemini 1.5 Pro selectable
- [ ] Shows correct pricing info
- [ ] Works with and without API key

### OpenAI Models
- [ ] GPT-4o selectable
- [ ] GPT-4o Mini selectable
- [ ] GPT-4 Turbo selectable
- [ ] GPT-3.5 Turbo selectable
- [ ] Requires API key
- [ ] Shows pricing info

### Anthropic Models
- [ ] Claude 3.5 Sonnet selectable
- [ ] Claude 3 Opus selectable
- [ ] Claude 3 Haiku selectable
- [ ] Requires API key
- [ ] Shows pricing info

**Test Each Model:**
Send message: "Hello, please respond with OK"
- [ ] Ollama TinyLlama responds
- [ ] Gemini Flash responds
- [ ] GPT-4o Mini responds (if API key available)
- [ ] Claude 3 Haiku responds (if API key available)

---

## 4. Chat Functionality Testing

### Basic Messaging
- [ ] Can send a text message
- [ ] Message appears in chat area
- [ ] AI response is received
- [ ] Response is properly formatted
- [ ] Code blocks render correctly
- [ ] Lists render correctly
- [ ] Bold/italic formatting works

### Message Interactions
- [ ] Can copy message content
- [ ] Can select message text
- [ ] Timestamps show (if enabled)
- [ ] Long messages scroll properly
- [ ] Links are clickable (if any)

### Chat History
- [ ] New chat creates blank conversation
- [ ] Can switch between chats
- [ ] Chat history persists
- [ ] Can rename chat
- [ ] Can delete chat
- [ ] Can export chat
- [ ] Can clear chat

**Test Messages:**
1. Short message: "Hello"
2. Long message: (100+ words)
3. Code block: ` ```python\nprint("test")\n``` `
4. Special characters: "Test @#$%^&*()_+{}|:<>?"
5. Emoji: "Test 😀 🎉 ❤️"

---

## 5. File Attachment Testing

### Supported File Types
- [ ] .txt file attaches successfully
- [ ] .pdf file attaches successfully
- [ ] .png image attaches and previews
- [ ] .jpg image attaches and previews
- [ ] .json file attaches successfully
- [ ] .md file attaches successfully

### File Operations
- [ ] Multiple files can be attached
- [ ] Can remove attached file before sending
- [ ] File size validation works
- [ ] Unsupported file type is rejected
- [ ] Large file (near limit) is handled
- [ ] Attached files shown in preview area

### File Size Limits
- [ ] 5MB limit enforced (if selected)
- [ ] 10MB limit enforced (if selected)
- [ ] 25MB limit enforced (if selected)
- [ ] Over-limit files are rejected with message

**Test Files:**
- [ ] Small text file (< 1MB)
- [ ] Medium PDF file (5-10MB)
- [ ] Large image file (near limit)
- [ ] Very large file (over limit) - should fail

---

## 6. Settings Configuration Testing

### Opening Settings
- [ ] Settings button opens modal
- [ ] Settings modal overlays main content
- [ ] Can close with X button
- [ ] Can close with Escape key
- [ ] Settings tabs are visible

### General Settings Tab
- [ ] Ollama URL field editable
- [ ] Default value is http://localhost:11434
- [ ] Test Connection button works
- [ ] Shows connection status
- [ ] Max File Size selector works
- [ ] Auto-save toggle works
- [ ] Settings save successfully

### Appearance Settings Tab
- [ ] Theme selector has 3 options (Dark/Light/System)
- [ ] Selecting theme applies immediately
- [ ] Compact mode toggle works
- [ ] Show timestamps toggle works
- [ ] Changes are visible immediately

### API Keys Settings Tab
- [ ] OpenAI key input (masked)
- [ ] Can paste API key
- [ ] Test button validates key
- [ ] Shows success/error message
- [ ] Anthropic key input works
- [ ] Gemini key input works
- [ ] Keys are saved securely

### MCP Servers Settings Tab
- [ ] MCP servers listed (if any)
- [ ] Can add new MCP server
- [ ] Can edit MCP server config
- [ ] Can enable/disable server
- [ ] Can remove MCP server

### Advanced Settings Tab
- [ ] Advanced options visible
- [ ] Rate limiting toggle works
- [ ] Security logging toggle works
- [ ] All changes save properly

**Test Connection Buttons:**
- [ ] Ollama - Test with correct URL
- [ ] Ollama - Test with wrong URL
- [ ] OpenAI - Test with valid key
- [ ] OpenAI - Test with invalid key
- [ ] Anthropic - Test with valid key
- [ ] Gemini - Test with valid key

---

## 7. Theme System Testing

### Theme Switching
- [ ] Dark theme applies fully
- [ ] Light theme applies fully
- [ ] System theme follows OS setting
- [ ] No visual glitches during switch
- [ ] All text remains readable
- [ ] All buttons remain visible

### Visual Inspection (Dark Theme)
- [ ] Background is dark
- [ ] Text is light-colored
- [ ] Buttons have good contrast
- [ ] Chat messages are readable
- [ ] Sidebar is consistent
- [ ] Settings modal themed

### Visual Inspection (Light Theme)
- [ ] Background is light
- [ ] Text is dark-colored
- [ ] Buttons have good contrast
- [ ] Chat messages are readable
- [ ] No "white on white" issues

### Theme Persistence
- [ ] Selected theme persists after restart
- [ ] System theme updates with OS change

---

## 8. MCP Integration Testing

### MCP Panel
- [ ] MCP toggle opens panel
- [ ] Panel slides in from side
- [ ] Close button closes panel
- [ ] Server list displays
- [ ] Connection status shows

### MCP Servers
- [ ] Available servers listed
- [ ] Can connect to server
- [ ] Connection status updates
- [ ] Can disconnect from server
- [ ] Error messages display

### MCP Toolbox
- [ ] Toolbox button opens menu
- [ ] Available tools listed
- [ ] Can use MCP tool
- [ ] Tool response displays
- [ ] Telemetry data shows

### MCP Security
- [ ] Authentication required (if configured)
- [ ] Credentials stored securely
- [ ] Invalid credentials rejected
- [ ] Connection encrypted

---

## 9. Voice Input Testing

### Voice Recording
- [ ] Voice button starts recording
- [ ] Microphone permission requested
- [ ] Recording indicator shows
- [ ] Can stop recording
- [ ] Audio converts to text
- [ ] Text appears in input field

### Voice Permissions
- [ ] First use requests permission
- [ ] Permission granted works
- [ ] Permission denied shows message
- [ ] Can retry after denial

### Voice Quality
- [ ] Clear speech recognized accurately
- [ ] Background noise handled
- [ ] Multiple languages work (if supported)

---

## 10. Keyboard Shortcuts Testing

### Essential Shortcuts
- [ ] Ctrl+N - New chat
- [ ] Ctrl+K - Clear chat
- [ ] Ctrl+Enter - Send message
- [ ] Ctrl+, - Open settings
- [ ] Escape - Close modals
- [ ] Ctrl+/ - Show shortcuts help (if available)

### Navigation Shortcuts
- [ ] Ctrl+1-9 - Switch chats (if supported)
- [ ] Ctrl+Tab - Next chat (if supported)
- [ ] Ctrl+Shift+Tab - Previous chat (if supported)

---

## 11. Security Testing

### Input Sanitization
- [ ] XSS attempt: `<script>alert('XSS')</script>` - should be escaped
- [ ] HTML injection: `<img src=x onerror=alert(1)>` - should be sanitized
- [ ] SQL injection characters: `' OR '1'='1` - should be safe
- [ ] Path traversal: `../../../etc/passwd` - should be blocked

### API Key Security
- [ ] API keys not visible in DevTools Network tab
- [ ] API keys not logged to console
- [ ] API keys stored encrypted
- [ ] API keys not in plaintext files

### CSP Enforcement
- [ ] CSP headers present (check DevTools)
- [ ] Inline script violations logged
- [ ] External script loading blocked (if not whitelisted)

---

## 12. Performance Testing

### Startup Performance
- [ ] Cold start < 3 seconds
- [ ] Warm start < 2 seconds
- [ ] Memory usage reasonable (< 200MB idle)

### Responsiveness
- [ ] UI remains responsive during AI response
- [ ] No lag when typing
- [ ] Smooth scrolling
- [ ] 60fps animations (check DevTools Performance)

### Large Data Handling
- [ ] 100+ messages in chat loads quickly
- [ ] Multiple chats (50+) don't slow down
- [ ] Large file attachment processes
- [ ] Long response (5000+ words) renders

### Memory Management
- [ ] Memory usage stable over time
- [ ] No memory leaks (monitor in Task Manager)
- [ ] Can run for extended period (1+ hour)

**Performance Metrics:**
```
Cold start: ___ seconds
Warm start: ___ seconds
Idle memory: ___ MB
Active memory: ___ MB
CPU usage idle: ____%
CPU usage active: ____%
```

---

## 13. Error Handling & Edge Cases

### Network Errors
- [ ] Disconnect internet - appropriate error shown
- [ ] Reconnect - app recovers gracefully
- [ ] API timeout - shows timeout message
- [ ] Rate limit - shows rate limit message

### Invalid Inputs
- [ ] Empty message submission - handled appropriately
- [ ] Message with only whitespace - handled
- [ ] Extremely long message (10,000+ chars) - handled
- [ ] Invalid API key - clear error message

### Edge Cases
- [ ] Switch models mid-conversation
- [ ] Send multiple messages rapidly
- [ ] Attach 10+ files at once
- [ ] Resize window to minimum
- [ ] Maximize window
- [ ] Run on second monitor (if available)

### App Crash Recovery
- [ ] Force close app - data not lost
- [ ] Restart after crash - recovers state
- [ ] Corrupted chat - app still launches

---

## 14. Accessibility Testing

### Keyboard Navigation
- [ ] Can tab through all controls
- [ ] Tab order is logical
- [ ] Enter activates buttons
- [ ] Space toggles checkboxes
- [ ] Escape closes modals

### Screen Reader Compatibility
- [ ] ARIA labels present
- [ ] Semantic HTML used
- [ ] Live regions announce updates
- [ ] Button purposes clear

### Visual Accessibility
- [ ] Sufficient color contrast
- [ ] Text readable at 200% zoom
- [ ] No information by color alone
- [ ] Focus indicators visible

---

## 15. Cross-Platform Testing (if applicable)

### Windows 10
- [ ] Application installs
- [ ] Application runs
- [ ] All features work
- [ ] Native UI elements

### Windows 11
- [ ] Application installs
- [ ] Application runs
- [ ] All features work
- [ ] Windows 11 UI fits

### Different Screen Resolutions
- [ ] 1920x1080 (Full HD)
- [ ] 1366x768 (Laptop)
- [ ] 2560x1440 (2K)
- [ ] 3840x2160 (4K)

### DPI Scaling
- [ ] 100% scaling
- [ ] 125% scaling
- [ ] 150% scaling
- [ ] 200% scaling

---

## 16. Integration Testing

### Ollama Integration
- [ ] Ollama detected if installed
- [ ] Can pull new models
- [ ] Models listed in selector
- [ ] Chat works with Ollama models

### API Integrations
- [ ] OpenAI API calls work
- [ ] Anthropic API calls work
- [ ] Google Gemini API calls work
- [ ] Error handling for all APIs

### File System Integration
- [ ] Can save chats
- [ ] Can load chats
- [ ] Can export chats
- [ ] Can import files

---

## 17. Update & Maintenance

### Auto-Update (if configured)
- [ ] Update check on launch
- [ ] Update notification shows
- [ ] Can download update
- [ ] Can install update
- [ ] Settings preserved after update

### Logs & Debugging
- [ ] Error logs accessible
- [ ] Security logs generated
- [ ] Performance logs available
- [ ] Logs don't contain sensitive data

---

## Test Results Summary

**Test Date:** _______________
**Tester:** _______________
**Version:** 2.0.0
**OS:** _______________
**Total Tests:** _____
**Passed:** _____
**Failed:** _____
**Skipped:** _____

### Critical Issues Found:
```
1.
2.
3.
```

### Minor Issues Found:
```
1.
2.
3.
```

### Recommendations:
```
1.
2.
3.
```

### Overall Assessment:
```
[ ] Ready for release
[ ] Minor fixes needed
[ ] Major fixes required
[ ] Not ready for release
```

---

**Sign-off:**

**Tester Signature:** _______________
**Date:** _______________

**Approver Signature:** _______________
**Date:** _______________
