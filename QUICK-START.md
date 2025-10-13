# Quick Start Guide - Easy API Setup
**For HJ Chat Desktop Users**
**Updated**: October 2, 2025

---

## 🚀 Super Easy Setup (5-10 minutes)

### Option 1: Run the Easy Setup Wizard

**Double-click**: `EASY-API-SETUP.bat`

This interactive wizard will:
- ✅ Open the right pages for you
- ✅ Guide you step-by-step
- ✅ Validate your credentials
- ✅ Configure everything automatically
- ✅ No manual editing needed!

---

## 📋 What You'll Need

### 1. GitHub Personal Access Token
**Free** | **2 minutes** | **No credit card**

**Get it here**: https://github.com/settings/tokens

**Quick steps**:
1. Click "Generate new token (classic)"
2. Name: "HJ Chat Desktop"
3. Check boxes for:
   - ✅ `repo` (all options under it)
   - ✅ `user` (read user data)
4. Scroll down, click "Generate token"
5. **Copy the token** (starts with `ghp_` or `github_pat_`)

**What you can do**:
- "List my GitHub repositories"
- "Show issues in [repo name]"
- "Create a pull request"

---

### 2. Brave Search API Key
**Free** | **2 minutes** | **2,000 searches/month free**

**Get it here**: https://brave.com/search/api/

**Quick steps**:
1. Click "Get Started"
2. Sign up with email
3. Verify email
4. Go to dashboard: https://api.search.brave.com/app/dashboard
5. **Copy your API key** (starts with `BSA`)

**What you can do**:
- "Search the web for latest AI news"
- "Find articles about Python programming"
- "Search for restaurants near me"

---

### 3. Monday.com API Token
**Free** | **2 minutes** | **Free tier available**

**Get it here**: https://monday.com/

**Quick steps**:
1. Log in to Monday.com
2. Click profile picture (bottom left corner)
3. Select "Developers"
4. Click "My Access Tokens"
5. Click "Generate" or "Show" existing
6. **Copy the token** (starts with `eyJ`)

**What you can do**:
- "List my Monday.com boards"
- "Create a task in Project Alpha"
- "Show tasks assigned to me"

---

## 🎯 Three Ways to Set Up

### Method 1: Easy Setup Wizard (Recommended)
**Fastest and easiest!**

1. Double-click `EASY-API-SETUP.bat`
2. Choose "All Three (Quick Setup)"
3. Follow the prompts
4. Done in 10 minutes!

**Perfect for**: Everyone, especially first-time users

---

### Method 2: Individual Setup Scripts
**Set up one service at a time**

```batch
setup-github-mcp.bat        # Just GitHub
setup-brave-search.bat      # Just Brave Search
setup-monday.bat            # Just Monday.com
```

**Perfect for**: Setting up services gradually

---

### Method 3: Copy-Paste Configuration
**For advanced users**

1. Open `mcp-config.json`
2. Find the service section
3. Change `"enabled": false` to `"enabled": true`
4. Paste your token/key in the `env` section
5. Save the file

**Perfect for**: Power users comfortable with JSON

---

## ✅ After Setup

### Restart the Application
Close and reopen HJ Chat Desktop to activate your new services.

### Test Your Services

**GitHub**:
```
"List my GitHub repositories"
"Show my recent commits"
```

**Brave Search**:
```
"Search for Claude AI latest news"
"Find Python tutorials"
```

**Monday.com**:
```
"Show my Monday boards"
"List tasks assigned to me"
```

---

## 🔒 Security Notes

### Your Credentials Are Safe
- ✅ Stored locally in `mcp-config.json`
- ✅ Protected by `.gitignore` (won't be committed)
- ✅ Never sent to any server except the service itself
- ✅ Automatic backup before changes

### Best Practices
1. **Never share** your tokens publicly
2. **Don't commit** `mcp-config.json` to Git
3. **Rotate tokens** every 90 days
4. **Revoke immediately** if compromised

---

## 📖 Getting Help

### Setup Issues?

**GitHub token not working?**
- Make sure you selected `repo` scope
- Token should start with `ghp_` or `github_pat_`
- Try generating a new token

**Brave Search failing?**
- Verify you're on free tier (2,000 queries/month)
- API key should start with `BSA`
- Check dashboard for usage limits

**Monday.com connection error?**
- Make sure you're logged into correct workspace
- Token should start with `eyJ`
- Verify token permissions

### Documentation
- **Full guides**: See `START-HERE.md`
- **All services**: See `MCP-COMPLETE-DOCUMENTATION.md`
- **Troubleshooting**: See `RECOMMENDATIONS.md`

---

## 🎉 What's Next?

### Already Enabled (No Setup Needed)
You already have these services working:
- 📁 **File System** - Access your files
- 🧠 **Memory** - Conversation context
- 🤖 **Web Automation** - Puppeteer browser
- 🧩 **Sequential Thinking** - Enhanced AI
- ☁️ **OneDrive Local** - Your OneDrive files

### Optional: More Services
When ready, set up these advanced services:
- **Google Drive** (5 min, OAuth) - `setup-google-drive.bat`
- **Slack** (3 min, Bot token) - `setup-slack.bat`
- **PostgreSQL** (2-10 min, Database) - `setup-postgresql.bat`
- **Everything Search** (5 min, Install) - `INSTALL-EVERYTHING.bat`

---

## 📊 Quick Reference Card

| Service | Time | Difficulty | Free Tier | Get Token |
|---------|------|------------|-----------|-----------|
| **GitHub** | 2 min | Easy | Yes | [github.com/settings/tokens](https://github.com/settings/tokens) |
| **Brave** | 2 min | Easy | 2K/mo | [brave.com/search/api](https://brave.com/search/api/) |
| **Monday** | 2 min | Easy | Yes | monday.com → Profile → Developers |

**Total Setup Time**: 6-10 minutes for all three
**Total Cost**: $0 (all free tiers)

---

## 🎓 Pro Tips

### Batch Setup
Set up all three at once using "Quick Setup" option - saves time!

### Test Immediately
After setup, test each service with a simple command to verify it works.

### Backup First
Setup wizard automatically backs up your config before changes.

### Keep Tokens Safe
Save your tokens in a password manager for easy access later.

---

## 🚀 Ready to Start?

**Run**: `EASY-API-SETUP.bat`

**Choose**: "All Three (Quick Setup)"

**Time**: 10 minutes

**Result**: Full-powered AI chat with GitHub, web search, and project management!

---

**Questions?** See `START-HERE.md` or `MCP-COMPLETE-DOCUMENTATION.md`

**Issues?** Check `.gitignore` includes `mcp-config.json`

**Success!** Enjoy your supercharged HJ Chat Desktop! 🎊
