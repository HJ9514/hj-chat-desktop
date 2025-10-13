# Easy Setup Guide - Semi-Automatic Email Sign-In
**Version**: 2.0
**Date**: October 2, 2025

---

## 🎯 Quick Start - One Command!

```bash
setup-wizard.bat
```

This launches an interactive wizard that:
- ✅ Auto-detects your email from git config
- ✅ Guides you through service selection
- ✅ Opens web pages at the right steps
- ✅ Validates all inputs
- ✅ Configures everything automatically

**Time**: 5-15 minutes total (depending on services chosen)

---

## 🔑 How Email Detection Works

### Automatic Detection
The wizard automatically detects your information from:

1. **Git Configuration**
   ```bash
   git config --global user.email  # Your email
   git config --global user.name   # Your name
   ```

2. **Windows Username**
   ```
   %USERNAME%  # Your Windows login
   ```

### If Not Detected
The wizard will ask you to enter:
- Your name
- Your primary email address

This information is saved to `user-info.json` for future use.

---

## 📋 Available Services

### ✅ Automatic (No Setup Needed)

Already configured and working:

| Service | Account Used | Auto-Detected From |
|---------|--------------|-------------------|
| **Filesystem** | Your Windows account | Windows username |
| **OneDrive Local** | Your OneDrive account | Windows OneDrive sync |
| **Memory** | Local storage | Your computer |
| **Puppeteer** | None needed | N/A |
| **Sequential** | None needed | N/A |

### ⚡ Quick Setup (2-5 minutes)

Simple token-based setup:

| Service | Setup Script | Account Needed | Time |
|---------|-------------|----------------|------|
| **GitHub** | `setup-github-mcp.bat` | GitHub account | 2 min |
| **Brave Search** | `setup-brave-search.bat` | Brave API account | 2 min |
| **Everything** | `INSTALL-EVERYTHING.bat` | None (local app) | 5 min |

### 🔐 OAuth Setup (5-10 minutes)

Guided OAuth flows:

| Service | Setup Script | Account Needed | Time |
|---------|-------------|----------------|------|
| **Google Drive** | `setup-google-drive.bat` | Gmail/Google account | 5 min |
| **OneDrive Cloud** | `setup-onedrive-cloud.bat` | Microsoft account | 5 min |
| **Slack** | `setup-slack.bat` | Slack workspace | 3 min |

---

## 🚀 Using the Setup Wizard

### Step 1: Run the Wizard
```bash
setup-wizard.bat
```

### Step 2: Confirm Your Information
```
========================================
Your Information
========================================
Name: HJ9514
Email: 133962109+HJ9514@users.noreply.github.com
Windows User: ASHSS
========================================

Is this information correct? (Y/N):
```

Type `Y` if correct, or `N` to update your git config.

### Step 3: Choose Services
```
1. GitHub Integration
2. Google Drive
3. Brave Search
4. OneDrive Cloud API
5. Slack
6. Everything Search
A. Set up ALL services
C. Custom selection
Q. Quit
```

- Type `1-6` for individual services
- Type `A` to set up all quick services
- Type `C` for custom selection

### Step 4: Follow the Prompts
The wizard will:
- ✅ Open browser windows at the right time
- ✅ Show you exactly what to do
- ✅ Validate your inputs
- ✅ Configure everything automatically
- ✅ Test the connection
- ✅ Provide test commands

---

## 📖 Individual Setup Guides

### GitHub Setup (2 minutes)

**Run**:
```bash
setup-github-mcp.bat
```

**Steps**:
1. Script opens https://github.com/settings/tokens
2. Sign in with **your GitHub account**
3. Click "Generate new token" → "Generate new token (classic)"
4. Fill in:
   - Note: `HJ Chat Desktop`
   - Expiration: 90 days (or your preference)
   - Scopes: Check `repo` (Full control of repositories)
5. Click "Generate token"
6. **Copy the token immediately** (you won't see it again!)
7. Paste it into the script prompt

**Your Account**: Uses whatever GitHub account you're signed into

**Test Commands**:
```
"List my GitHub repositories"
"Show issues in [repo-name]"
"Search for 'bug' in my repos"
```

---

### Google Drive Setup (5 minutes)

**Run**:
```bash
setup-google-drive.bat
```

**Steps**:
1. Script detects your email: `your.email@gmail.com`
2. Opens Google Cloud Console
3. Guides you through:
   - Creating a project
   - Enabling Drive API
   - Creating OAuth credentials
   - Authorizing with **your Gmail account**
   - Getting refresh token

**Your Account**: You sign in with your Google/Gmail account during OAuth

**Test Commands**:
```
"List files in my Google Drive"
"Search Google Drive for 'report'"
"Show recent files in Google Drive"
```

---

### Brave Search Setup (2 minutes)

**Run**:
```bash
setup-brave-search.bat
```

**Steps**:
1. Script opens https://brave.com/search/api/
2. Click "Get Started"
3. Sign up with **your email**
4. Choose plan:
   - Free: 2,000 queries/month
   - Data for AI: $5/month (10,000 queries)
5. Create API key
6. Copy and paste into script

**Your Account**: Create account with any email address

**Test Commands**:
```
"Search the web for latest AI news"
"Find Python asyncio tutorials"
"Search for images of neural networks"
```

---

### OneDrive Cloud Setup (5 minutes)

**Run**:
```bash
setup-onedrive-cloud.bat
```

**Important**: Most users should use "OneDrive Local" (already working).
Only set up Cloud API if you need to access a different account.

**Steps**:
1. Script detects your email
2. Opens Azure Portal
3. Guides you through:
   - Creating Azure AD app
   - Adding permissions
   - Getting client ID/secret
   - Authorizing with **your Microsoft account**
   - Getting refresh token

**Your Account**: You sign in with your Microsoft account during OAuth

**Test Commands**:
```
"List cloud files in OneDrive"
"Show shared files in OneDrive"
"Search OneDrive cloud for 'report'"
```

---

### Slack Setup (3 minutes)

**Run**:
```bash
setup-slack.bat
```

**Steps**:
1. Script opens https://api.slack.com/apps
2. Sign in with **your Slack workspace account**
3. Create new app
4. Add bot permissions
5. Install to **your workspace**
6. Copy bot token
7. Get team ID from workspace URL

**Your Account**: Uses your Slack workspace account

**Test Commands**:
```
"List my Slack channels"
"Send message to #general: Hello!"
"Read recent messages from #general"
```

**Important**: Invite the bot to channels:
```
/invite @HJ Chat Desktop
```

---

### Everything Search Setup (5 minutes)

**Run** (as Administrator):
```bash
INSTALL-EVERYTHING.bat
enable-everything-mcp.bat
```

**Steps**:
1. Downloads Everything installer
2. Installs as Windows service
3. Indexes your drives
4. Configures MCP server

**Your Account**: Uses local Windows installation (your computer)

**Test Commands**:
```
"Find all PDF files"
"Search for files modified today"
"Show large files over 100MB"
```

---

## 🔐 How Your Credentials Are Stored

### Storage Location
All credentials are saved to:
```
C:\Users\ASHSS\OneDrive\Desktop\HJ CHAT UI...\mcp-config.json
```

### User Information
Auto-detected information saved to:
```
user-info.json
```

### Security Best Practices

✅ **DO**:
- Keep `mcp-config.json` private
- Add to `.gitignore`
- Store only on your local machine
- Rotate tokens every 90 days

❌ **DON'T**:
- Commit to Git
- Share with others
- Store in cloud sync folders (except OneDrive local)
- Take screenshots showing tokens

### File Permissions
- Only YOUR Windows account can read these files
- Files are in your user directory
- Not accessible by other users

---

## 🔄 How Account Detection Works

### For Each Service:

#### Automatic Services
```
Filesystem → Uses your Windows username (ASHSS)
OneDrive Local → Uses Windows OneDrive sync folder
Memory → Local app data (your computer)
```

#### Token-Based Services
```
GitHub → Token tied to YOUR GitHub account (HJ9514)
Brave → API key tied to YOUR Brave account
```

#### OAuth Services
```
Google Drive → OAuth token for YOUR Gmail account
OneDrive Cloud → OAuth token for YOUR Microsoft account
Slack → Bot token for YOUR Slack workspace
```

### Example: Google Drive

1. Wizard detects: `your.email@gmail.com`
2. Opens OAuth page pre-filled with your email
3. You sign in to Google with that email
4. OAuth consent shows: "Allow HJ Chat to access Google Drive for your.email@gmail.com"
5. You click "Allow"
6. Refresh token is now tied to that specific account
7. HJ Chat can only access what that account can access

---

## 🎯 Troubleshooting

### Email Not Detected

**Problem**: Wizard doesn't detect your email

**Solution**:
```bash
git config --global user.email "your.email@example.com"
git config --global user.name "Your Name"
```

Then run wizard again.

---

### Wrong Account Detected

**Problem**: Wizard detected wrong email

**Solution**: When prompted, type `N` and enter correct email

Or update git config:
```bash
git config --global user.email "correct.email@example.com"
```

---

### OAuth Not Working

**Problem**: Failed to get refresh token

**Common Causes**:
1. Authorization code expired (get new one)
2. Extra characters copied (check for spaces)
3. Wrong redirect URI (must be `http://localhost:8080`)
4. Permissions not granted

**Solution**: Run setup script again with fresh credentials

---

### Token Invalid

**Problem**: Service says token is invalid

**Solution**:
1. Regenerate token
2. Run setup script again
3. Make sure you're signed into correct account

---

## 📊 Setup Comparison

| Method | Time | Difficulty | Services |
|--------|------|------------|----------|
| **Setup Wizard** | 5-15 min | Easy | Quick setups (GitHub, Brave, Everything) |
| **Individual Scripts** | 2-5 min each | Easy | Any single service |
| **Manual Configuration** | 10-20 min | Medium | Advanced customization |

### Recommended Approach

**First-Time Users**:
```bash
setup-wizard.bat  # Start here
```

**Adding More Services Later**:
```bash
setup-google-drive.bat  # Individual scripts
setup-slack.bat
```

**Advanced Users**:
- Edit `mcp-config.json` directly
- See `MCP-COMPLETE-DOCUMENTATION.md`

---

## ✅ Success Checklist

### After Setup

- [ ] Credentials saved to `mcp-config.json`
- [ ] User info saved to `user-info.json`
- [ ] `.gitignore` includes `mcp-config.json`
- [ ] Restarted HJ Chat Desktop
- [ ] Tested with provided test commands
- [ ] Services responding correctly

### Verification

Run the verification script:
```bash
test-mcp-servers.bat
```

Expected output:
```
✓ Configuration file found
✓ X servers enabled
✓ All paths verified
✓ Node.js and npx ready
```

---

## 📞 Getting Help

### If Setup Fails

1. **Check Logs**: Look for error messages
2. **Re-run Script**: Many issues are transient
3. **Verify Account**: Make sure you're signed into correct account
4. **Check Permissions**: Some services need admin access

### Documentation

- **Quick Start**: `START-HERE.md`
- **Complete Reference**: `MCP-COMPLETE-DOCUMENTATION.md`
- **Troubleshooting**: `COMPREHENSIVE-APP-MCP-AUDIT.md`
- **This Guide**: `EASY-SETUP-GUIDE.md`

---

## 🎉 You're All Set!

Once setup is complete:

1. ✅ Restart HJ Chat Desktop
2. ✅ Try test commands
3. ✅ Explore capabilities
4. ✅ Set up more services as needed

**Your MCP servers are now connected to YOUR accounts using YOUR emails!**

---

**Created**: October 2, 2025
**Purpose**: Semi-automatic email-based setup guide
**Difficulty**: Easy
**Time**: 5-15 minutes per service

---

*Happy chatting with your AI assistant!* 🚀
