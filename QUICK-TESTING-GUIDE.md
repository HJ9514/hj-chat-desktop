# Quick Testing Guide
**HJ Chat Desktop v2.0.0**

## 🚀 Getting Started (5 minutes)

### 1. Pre-Testing Setup
```bash
# Open terminal in application directory
cd "C:\Users\ASHSS\OneDrive\Desktop\HJ CHAT UI -20250917T071718Z-1-001 - Copy\HJ-Chat-Desktop"

# Install dependencies (if not done)
npm install

# Start manual testing session
START-MANUAL-TESTING.bat
```

### 2. What You'll Need
- ✅ Application running
- ✅ MANUAL-TEST-RESULTS.csv open (for tracking)
- ✅ BUG-REPORT-TEMPLATE.md ready (if bugs found)
- ✅ MANUAL-TESTING-CHECKLIST.md for reference
- ⚠️ Optional: API keys (OpenAI, Anthropic, Gemini)
- ⚠️ Optional: Ollama installed

### 3. Quick Test Order
**Test in this sequence for best coverage:**

#### Phase 1: Basic UI (10 min)
1. Application launches successfully
2. All buttons visible and clickable
3. All menus open and close
4. Theme switching works
5. Settings modal opens/closes

#### Phase 2: Core Functionality (20 min)
6. Can create new chat
7. Can send/receive messages (with any model)
8. Can switch between chats
9. Can delete chats
10. Chat history persists

#### Phase 3: Advanced Features (20 min)
11. File attachments work
12. Voice input works
13. MCP panel opens
14. Keyboard shortcuts work
15. Custom gems work

#### Phase 4: Settings & Configuration (15 min)
16. All settings save properly
17. API keys can be entered
18. Test connections work
19. Theme preferences persist
20. Settings survive restart

#### Phase 5: Edge Cases & Errors (15 min)
21. Empty message handling
22. Large file rejection
23. Network error handling
24. Invalid input handling
25. Performance under load

---

## 📋 Testing Each Feature

### ✅ TESTING BUTTONS (15 minutes)

#### New Chat Button
1. Click **New Chat** button (⊕)
2. Verify new blank chat appears
3. Mark **UI-001** in CSV as "Pass" or "Fail"

#### Theme Toggle Button
1. Click **Theme Toggle** button (◑)
2. Observe theme changes
3. Verify all elements update
4. Mark **UI-009** as "Pass" or "Fail"

#### Settings Button
1. Click **Settings** button (⚙)
2. Verify settings modal opens
3. Verify all tabs visible
4. Click X to close
5. Press Escape to close
6. Mark **UI-010** as "Pass" or "Fail"

#### Send Button
1. Type "test" in message box
2. Click **Send** button (➤)
3. Verify message appears in chat
4. Wait for AI response
5. Mark **UI-011** as "Pass" or "Fail"

#### Attach File Button
1. Click **Attach** button (📎)
2. Select a file
3. Verify file preview appears
4. Send message with file
5. Mark **UI-012** as "Pass" or "Fail"

**Continue for all 23 buttons...**

---

### ✅ TESTING TOGGLES (5 minutes)

#### Auto-Save Toggle
1. Open Settings → General
2. Toggle **Auto-save chats**
3. Verify checkmark appears/disappears
4. Close and reopen settings
5. Verify state persisted
6. Mark **TOG-001** as "Pass" or "Fail"

#### Compact Mode Toggle
1. Open Settings → Appearance
2. Toggle **Compact mode**
3. Verify UI becomes more compact
4. Toggle off
5. Verify UI returns to normal
6. Mark **TOG-002** as "Pass" or "Fail"

#### Show Timestamps Toggle
1. Open Settings → Appearance
2. Toggle **Show timestamps**
3. Send a message
4. Verify timestamp shows/hides
5. Mark **TOG-003** as "Pass" or "Fail"

---

### ✅ TESTING MODEL SELECTOR (20 minutes)

#### Test Each Model Category

**Ollama Models (Local - FREE):**
1. Select **TinyLlama**
2. Send message: "Say OK"
3. Verify response (if Ollama installed)
4. Mark **SEL-001** as "Pass" or "Fail"
5. Repeat for Gemma 2B, Llama 2, Mistral

**Google Gemini Models:**
1. Select **Gemini 1.5 Flash**
2. Send message: "Say OK"
3. Verify response
4. Mark **SEL-005** as "Pass" or "Fail"
5. Test with and without API key

**OpenAI Models (if you have API key):**
1. Go to Settings → API Keys
2. Enter OpenAI key
3. Test connection
4. Select **GPT-4o Mini**
5. Send message: "Say OK"
6. Mark **SEL-009** as "Pass" or "Fail"

**Anthropic Models (if you have API key):**
1. Go to Settings → API Keys
2. Enter Anthropic key
3. Test connection
4. Select **Claude 3 Haiku**
5. Send message: "Say OK"
6. Mark **SEL-014** as "Pass" or "Fail"

---

### ✅ TESTING CHAT FUNCTIONALITY (15 minutes)

#### Basic Messaging
```
Test: CHAT-001 - Send Text Message
1. Type "Hello, this is a test message"
2. Click Send or press Ctrl+Enter
3. Message appears in chat area
4. Mark as Pass/Fail
```

```
Test: CHAT-002 - Receive AI Response
1. Wait for AI to respond
2. Response appears below your message
3. Response is properly formatted
4. Mark as Pass/Fail
```

```
Test: CHAT-003 - Message Formatting
1. Send message with **bold** text
2. Send message with *italic* text
3. Send message with `code` blocks
4. Verify formatting renders
5. Mark as Pass/Fail
```

#### Chat Management
```
Test: CHAT-008 - Create New Chat
1. Click New Chat button
2. New blank chat opens
3. Old chat still in sidebar
4. Mark as Pass/Fail
```

```
Test: CHAT-009 - Switch Between Chats
1. Click different chat in sidebar
2. Chat content loads
3. Can send messages in new chat
4. Mark as Pass/Fail
```

```
Test: CHAT-010 - Delete Chat
1. Click checkbox next to chat
2. Click Delete button
3. Confirm deletion
4. Chat removed from list
5. Mark as Pass/Fail
```

---

### ✅ TESTING FILE ATTACHMENTS (10 minutes)

#### Single File Attachment
```
Test: FILE-001 - Attach Single File
1. Click Attach button (📎)
2. Select an image file
3. File preview appears
4. Click Send
5. File is processed
6. Mark as Pass/Fail
```

#### Multiple Files
```
Test: FILE-002 - Attach Multiple Files
1. Click Attach button
2. Select 2-3 files (Ctrl+Click)
3. All files show in preview
4. Can remove individual files
5. Send message with all files
6. Mark as Pass/Fail
```

#### File Validation
```
Test: FILE-004 - File Size Validation
1. Settings → General → Max File Size = 10MB
2. Try to attach 15MB file
3. Should be rejected with error
4. Mark as Pass/Fail
```

```
Test: FILE-005 - File Type Validation
1. Try to attach .exe file
2. Should be rejected (not in accept list)
3. Try .pdf, .png, .txt - should work
4. Mark as Pass/Fail
```

---

### ✅ TESTING MCP INTEGRATION (10 minutes)

```
Test: MCP-001 - Open MCP Panel
1. Click MCP Toggle button (🔌)
2. Panel slides in from right
3. MCP servers listed (if configured)
4. Mark as Pass/Fail
```

```
Test: MCP-002 - Close MCP Panel
1. Click X button on panel
2. Panel closes
3. Click MCP toggle again
4. Panel reopens
5. Mark as Pass/Fail
```

```
Test: MCP-006 - MCP Toolbox
1. Click MCP Toolbox button (🔧)
2. Toolbox menu appears
3. Available tools listed
4. Can select a tool
5. Mark as Pass/Fail
```

---

### ✅ TESTING SETTINGS (20 minutes)

#### General Settings
```
Test: SET-004 - Save General Settings
1. Open Settings → General
2. Change Ollama URL to "http://localhost:11434"
3. Change Max File Size to 25MB
4. Toggle Auto-save
5. Close settings
6. Reopen settings
7. Verify all changes saved
8. Mark as Pass/Fail
```

#### Appearance Settings
```
Test: SET-005 - Save Appearance Settings
1. Open Settings → Appearance
2. Change Theme to "Light"
3. Enable Compact Mode
4. Enable Show Timestamps
5. Close settings
6. Verify UI updated
7. Restart app
8. Verify settings persisted
9. Mark as Pass/Fail
```

#### API Keys
```
Test: SET-006 - Save API Keys
1. Open Settings → API Keys
2. Enter OpenAI key: "sk-test123"
3. Click Test button
4. Observe result (should fail for fake key)
5. Close settings
6. Reopen settings
7. Verify key is saved (masked)
8. Mark as Pass/Fail
```

---

### ✅ TESTING THEME SYSTEM (10 minutes)

```
Test: THEME-001 - Switch to Dark Theme
1. Click Theme Toggle OR Settings → Appearance
2. Select "Dark"
3. Background becomes dark
4. Text becomes light
5. All elements visible
6. Mark as Pass/Fail
```

```
Test: THEME-002 - Switch to Light Theme
1. Select "Light" theme
2. Background becomes light
3. Text becomes dark
4. No white-on-white issues
5. Mark as Pass/Fail
```

```
Test: THEME-004 - Theme Persistence
1. Select "Dark" theme
2. Close application
3. Reopen application
4. Theme is still dark
5. Mark as Pass/Fail
```

---

### ✅ TESTING KEYBOARD SHORTCUTS (5 minutes)

```
Test: KEY-001 - Ctrl+N (New Chat)
1. Press Ctrl+N
2. New chat created
3. Mark as Pass/Fail
```

```
Test: KEY-002 - Ctrl+K (Clear Chat)
1. Have some messages in chat
2. Press Ctrl+K
3. Confirmation dialog appears
4. Confirm - chat cleared
5. Mark as Pass/Fail
```

```
Test: KEY-003 - Ctrl+Enter (Send Message)
1. Type a message
2. Press Ctrl+Enter
3. Message sends
4. Mark as Pass/Fail
```

```
Test: KEY-004 - Ctrl+, (Settings)
1. Press Ctrl+Comma
2. Settings opens
3. Mark as Pass/Fail
```

```
Test: KEY-005 - Escape (Close Modals)
1. Open settings
2. Press Escape
3. Settings closes
4. Mark as Pass/Fail
```

---

### ✅ TESTING VOICE INPUT (5 minutes)

```
Test: VOICE-001 - Start Recording
1. Click Voice button (🎤)
2. Browser asks for microphone permission
3. Grant permission
4. Recording indicator appears
5. Mark as Pass/Fail
```

```
Test: VOICE-002 - Stop Recording
1. While recording, click voice button again
2. Recording stops
3. Audio is processed
4. Mark as Pass/Fail
```

```
Test: VOICE-003 - Voice-to-Text
1. Start recording
2. Say "This is a test"
3. Stop recording
4. Text appears in message box
5. Mark as Pass/Fail
```

---

### ✅ TESTING CUSTOM INSTRUCTIONS (GEMS) (10 minutes)

```
Test: GEMS-001 - Add New Gem
1. Click Gems Add button (⊕)
2. Dialog appears
3. Enter name: "Be Brief"
4. Enter instruction: "Always respond in 1 sentence"
5. Save
6. Gem appears in list
7. Mark as Pass/Fail
```

```
Test: GEMS-002 - Edit Gem
1. Click on existing gem
2. Edit dialog appears
3. Change text
4. Save
5. Changes reflected
6. Mark as Pass/Fail
```

```
Test: GEMS-004 - Apply Gem to Chat
1. Click a gem to activate it
2. Send a message
3. AI follows the gem instruction
4. Mark as Pass/Fail
```

---

### ✅ TESTING SECURITY (10 minutes)

```
Test: SEC-001 - XSS Prevention
1. In message box, type: <script>alert('XSS')</script>
2. Send message
3. Script should NOT execute
4. Text should be displayed as-is or escaped
5. Mark as Pass/Fail
```

```
Test: SEC-002 - Input Sanitization
1. Try pasting: <img src=x onerror=alert(1)>
2. Send message
3. No alert should pop up
4. HTML should be escaped
5. Mark as Pass/Fail
```

```
Test: SEC-003 - API Key Encryption
1. Open DevTools (Ctrl+Shift+I)
2. Go to Application → Local Storage
3. Look for API keys
4. Keys should be encrypted/not plaintext
5. Mark as Pass/Fail
```

---

### ✅ TESTING PERFORMANCE (15 minutes)

```
Test: PERF-001 - Startup Time
1. Close application completely
2. Start timer
3. Launch application
4. Stop timer when UI is fully loaded
5. Should be < 3 seconds
6. Mark as Pass/Fail
```

```
Test: PERF-002 - Message Send Latency
1. Type a message
2. Start timer
3. Click Send
4. Stop when message appears
5. Should be < 100ms
6. Mark as Pass/Fail
```

```
Test: PERF-004 - Memory Usage
1. Open Task Manager
2. Find HJ Chat process
3. Note idle memory usage
4. Send 50 messages
5. Note active memory usage
6. Should be reasonable (<500MB)
7. Mark as Pass/Fail
```

---

### ✅ TESTING ERROR HANDLING (15 minutes)

```
Test: ERR-001 - Network Disconnection
1. Disconnect internet
2. Try to send message with OpenAI model
3. Should show error message
4. Reconnect internet
5. Retry - should work
6. Mark as Pass/Fail
```

```
Test: ERR-002 - Invalid API Key
1. Settings → API Keys
2. Enter fake OpenAI key: "sk-fake123"
3. Click Test
4. Should show "Invalid API key" error
5. Clear error message
6. Mark as Pass/Fail
```

```
Test: ERR-003 - Ollama Not Installed
1. Select Ollama model
2. If Ollama not installed, should show message
3. "Get FREE Models" button should appear
4. Clicking button shows installation guide
5. Mark as Pass/Fail
```

```
Test: ERR-005 - Empty Message Submission
1. Click Send with empty message box
2. Should either:
   - Do nothing (no-op)
   - Show "Please enter a message"
3. Should not crash
4. Mark as Pass/Fail
```

---

## 📊 Tracking Your Progress

### Update CSV File
After each test, update **MANUAL-TEST-RESULTS.csv**:

1. Open in Excel or text editor
2. Find the test ID (e.g., UI-001)
3. Update Status: "Pass", "Fail", "Blocked", or "Skip"
4. Add Notes if needed
5. Add your name as Tester
6. Add current date
7. Save file

**Example:**
```csv
UI-001,Buttons,New Chat Button,Pass,Works perfectly,N/A,John,2025-10-03
UI-002,Buttons,Select All,Fail,Button not clickable,High,John,2025-10-03
```

### Report Bugs
If you find a bug:

1. Open **BUG-REPORT-TEMPLATE.md**
2. Fill out a bug report section
3. Include:
   - What you did
   - What happened
   - What should have happened
   - Screenshots/console errors
4. Assign severity (Critical/High/Medium/Low)
5. Save file

---

## 🎯 Priority Testing Areas

### Must Test (Critical)
1. ✅ Application launches
2. ✅ Can send/receive messages
3. ✅ Chats persist
4. ✅ Settings save
5. ✅ No crashes

### Should Test (High Priority)
6. ✅ All buttons work
7. ✅ File attachments work
8. ✅ Theme switching works
9. ✅ Model selector works
10. ✅ Error handling graceful

### Nice to Test (Medium Priority)
11. ✅ Voice input works
12. ✅ MCP integration works
13. ✅ Keyboard shortcuts work
14. ✅ Gems work
15. ✅ Performance acceptable

### Optional Test (Low Priority)
16. ⚠️ All 13+ models tested
17. ⚠️ Edge cases covered
18. ⚠️ Accessibility verified
19. ⚠️ Extensive stress testing
20. ⚠️ Cross-platform testing

---

## 📈 Completion Tracking

**Total Tests:** 115
**Completed:** _____ / 115
**Pass Rate:** _____ %

**By Category:**
- Buttons: _____ / 23
- Toggles: _____ / 3
- Selects: _____ / 21
- Inputs: _____ / 6
- Chat: _____ / 12
- Files: _____ / 8
- MCP: _____ / 7
- Settings: _____ / 9
- Theme: _____ / 5
- Keyboard: _____ / 5
- Voice: _____ / 4
- Gems: _____ / 5
- Security: _____ / 4
- Performance: _____ / 5
- Errors: _____ / 5

---

## ✅ Final Checklist

### Before Signing Off
- [ ] All critical tests completed
- [ ] CSV file filled out
- [ ] Bugs documented (if any)
- [ ] No unresolved crashes
- [ ] Settings tested and working
- [ ] At least one model tested successfully
- [ ] Theme switching verified
- [ ] File attachment verified

### Sign-off
**Tester:** _______________
**Date:** _______________
**Total Time:** _____ hours
**Recommendation:** [ ] Pass [ ] Pass with issues [ ] Fail

---

## 🆘 Troubleshooting

### Application Won't Start
```bash
# Clear cache
rm -rf node_modules
npm install

# Try again
npm start
```

### DevTools Not Opening
- Press: `Ctrl + Shift + I`
- Or: Settings → View → Toggle Developer Tools

### Tests Failing Unexpectedly
1. Check console for errors
2. Try restarting application
3. Clear cache/data
4. Re-test to confirm

### Need Help?
- See: MANUAL-TESTING-CHECKLIST.md (detailed version)
- See: TEST-EXECUTION-RESULTS.md (automated test results)
- See: COMPREHENSIVE-TEST-PLAN.md (full test plan)

---

**Happy Testing! 🚀**
