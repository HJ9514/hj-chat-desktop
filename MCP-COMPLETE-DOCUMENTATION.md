# Complete MCP Documentation
**HJ Chat Desktop - Model Context Protocol Integration**
**Date**: October 2, 2025
**Version**: 2.0

---

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Server Reference](#server-reference)
4. [Setup Instructions](#setup-instructions)
5. [Usage Examples](#usage-examples)
6. [Advanced Configuration](#advanced-configuration)
7. [Troubleshooting](#troubleshooting)
8. [Best Practices](#best-practices)

---

## Overview

### What is MCP?

**MCP (Model Context Protocol)** is a standardized protocol that allows AI assistants to interact with external tools and services. Think of it as "plugins" for your AI assistant.

### Benefits

- **Extended Capabilities**: Access files, databases, cloud storage, web search
- **Real-time Data**: Query live systems instead of relying on training data
- **Automation**: Interact with GitHub, Slack, and other services
- **Privacy**: Local processing where possible (filesystem, memory)

### Architecture

```
┌─────────────────┐
│   HJ Chat UI    │
└────────┬────────┘
         │
    ┌────▼─────┐
    │   MCP    │
    │  Bridge  │
    └────┬─────┘
         │
    ┌────▼────────────────────────┐
    │  MCP Servers (12 total)     │
    ├─────────────────────────────┤
    │ ✅ Filesystem               │
    │ ✅ Memory                   │
    │ ✅ Puppeteer                │
    │ ✅ Sequential Thinking      │
    │ ✅ OneDrive Local           │
    │ ⚠️  GitHub                  │
    │ ⚠️  PostgreSQL              │
    │ ⚠️  Slack                   │
    │ ⚠️  Google Drive            │
    │ ⚠️  Brave Search            │
    │ ⚠️  Everything              │
    │ ⚠️  OneDrive Cloud          │
    └─────────────────────────────┘

✅ = Ready to use
⚠️  = Needs configuration
```

---

## Quick Start

### Ready to Use (No Setup Required)

These 5 servers work immediately:

```bash
# 1. Filesystem
"List all files in my Documents folder"
"Create a new file called notes.txt"

# 2. Memory
"Remember that my project deadline is October 15"
"What was my project deadline?"

# 3. Puppeteer
"Take a screenshot of https://github.com"
"Scrape headlines from news.ycombinator.com"

# 4. Sequential Thinking
"Help me plan a multi-step project"
"Break down this complex problem"

# 5. OneDrive Local
"List files in my OneDrive folder"
"Read the contents of OneDrive/report.txt"
```

### Installation Scripts

For Windows-specific features:

```batch
REM Install Everything search (Windows)
INSTALL-EVERYTHING.bat

REM Enable Everything MCP
enable-everything-mcp.bat
```

---

## Server Reference

### 📁 Filesystem Server

**Status**: ✅ **Active**
**Path**: `C:\Users\ASHSS`
**Auto-start**: Yes

#### Capabilities
- Read files and directories
- Write and create files
- Delete files (with confirmation)
- List directory contents
- Search for files

#### Usage Examples
```
"Read the file C:\Users\ASHSS\Documents\report.txt"
"List all PDF files in my Downloads folder"
"Create a new folder called 'Projects'"
"Show me the contents of my Desktop"
"Find all files containing 'budget' in their name"
```

#### Configuration
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "C:\\Users\\ASHSS"],
  "enabled": true,
  "autoStart": true
}
```

#### Security
- Can only access `C:\Users\ASHSS` and subdirectories
- Cannot access Windows system files
- Write operations may require confirmation

---

### 🧠 Memory Server

**Status**: ✅ **Active**
**Auto-start**: Yes

#### Capabilities
- Store information across conversations
- Retrieve stored information
- Clear stored memory
- Key-value storage

#### Usage Examples
```
"Remember that my manager's name is Sarah"
"Store this: quarterly review is scheduled for October 20"
"What is my manager's name?"
"Show me everything you remember about me"
"Forget everything about the quarterly review"
```

#### Configuration
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-memory"],
  "enabled": true,
  "autoStart": true
}
```

#### Persistence
- Memory persists across app restarts
- Stored in local database
- Can be cleared manually

---

### 🤖 Puppeteer Server

**Status**: ✅ **Active**
**Auto-start**: Yes

#### Capabilities
- Navigate to websites
- Take screenshots
- Scrape web content
- Fill forms and click buttons
- Extract structured data

#### Usage Examples
```
"Take a screenshot of https://github.com"
"Navigate to https://example.com and click the login button"
"Scrape all product names from https://example.com/products"
"Fill the form on https://example.com/contact with my details"
"Extract all links from https://news.ycombinator.com"
```

#### Configuration
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-puppeteer"],
  "enabled": true,
  "autoStart": true
}
```

#### Performance
- First use downloads Chromium (~300MB, one-time)
- Headless browser mode (no visible window)
- Screenshots saved to temp directory

---

### 🧩 Sequential Thinking Server

**Status**: ✅ **Active**
**Auto-start**: Yes

#### Capabilities
- Enhanced step-by-step reasoning
- Complex problem decomposition
- Multi-step planning
- Logical analysis

#### Usage Examples
```
"Help me plan launching a new product step by step"
"Analyze this business problem systematically: [problem]"
"Break down how to learn Python from scratch"
"What are the logical steps to debug this code?"
"Plan a multi-phase project with dependencies"
```

#### Configuration
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"],
  "enabled": true,
  "autoStart": true
}
```

#### How It Works
- Enhances AI reasoning behind the scenes
- More thorough analysis for complex questions
- Better handling of multi-step problems

---

### ☁️ OneDrive Local Server

**Status**: ✅ **Active**
**Path**: `C:\Users\ASHSS\OneDrive`
**Auto-start**: Yes

#### Capabilities
- Read OneDrive files (offline)
- Write to OneDrive folder
- List OneDrive contents
- Fast local access

#### Usage Examples
```
"List all files in my OneDrive"
"Read OneDrive/Documents/budget.xlsx"
"Create a new file in OneDrive/Notes"
"Show me recent files in OneDrive"
"Copy this file to OneDrive"
```

#### Configuration
```json
{
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "C:\\Users\\ASHSS\\OneDrive"],
  "enabled": true,
  "autoStart": true
}
```

#### Requirements
- OneDrive must be installed and syncing
- Uses local filesystem access (fast)
- Changes sync automatically via OneDrive

---

### 🐙 GitHub Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 2 minutes

#### Capabilities
- Read repositories
- Create/edit files
- Manage issues and pull requests
- Search code
- View commit history

#### Setup Instructions

1. **Generate Token**
   ```
   Visit: https://github.com/settings/tokens
   Click: "Generate new token (classic)"
   Name: HJ Chat Desktop
   Scopes: repo, read:org, user
   Copy token (starts with ghp_)
   ```

2. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "github": {
     "enabled": true,
     "autoStart": true,
     "env": {
       "GITHUB_TOKEN": "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
     }
   }
   ```

3. **Restart App**

#### Usage Examples
```
"List my GitHub repositories"
"Show issues in myrepo/project"
"Create a new issue in myrepo: Bug in login"
"Search for 'authentication' in my repositories"
"Show recent commits in myrepo"
"Create a pull request from feature-branch to main"
```

#### Security
- Token stored locally (not shared)
- Read-only by default
- Write access requires 'repo' scope

---

### 🗄️ PostgreSQL Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 10 minutes

#### Capabilities
- Execute SQL queries
- Read table schemas
- Insert/update/delete data
- Database introspection

#### Setup Instructions

1. **Install PostgreSQL** (if not installed)
   ```bash
   # WSL/Linux
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   sudo service postgresql start
   ```

2. **Create Database**
   ```bash
   sudo -u postgres psql
   CREATE DATABASE hjchat;
   CREATE USER hjchat_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE hjchat TO hjchat_user;
   \q
   ```

3. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "postgres": {
     "enabled": true,
     "autoStart": true,
     "args": ["-y", "@modelcontextprotocol/server-postgres",
              "postgresql://hjchat_user:secure_password@localhost:5432/hjchat"],
     "env": {
       "PGUSER": "hjchat_user",
       "PGPASSWORD": "secure_password",
       "PGHOST": "localhost",
       "PGPORT": "5432",
       "PGDATABASE": "hjchat"
     }
   }
   ```

4. **Restart App**

#### Usage Examples
```
"Show all tables in the database"
"Query the users table"
"SELECT * FROM users WHERE created_at > '2024-01-01'"
"Insert a new record into users table"
"Show the schema for products table"
"Count total rows in orders table"
```

#### Security
- Connection encrypted
- Credentials stored locally
- Use strong passwords

---

### 💬 Slack Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 5 minutes

#### Capabilities
- Send messages to channels
- Read channel messages
- List channels and users
- Upload files
- Search messages

#### Setup Instructions

1. **Create Slack App**
   ```
   Visit: https://api.slack.com/apps
   Click: "Create New App" → "From scratch"
   Name: HJ Chat Bot
   Select your workspace
   ```

2. **Add Permissions**
   ```
   Go to: OAuth & Permissions → Bot Token Scopes
   Add:
   - channels:read (View channels)
   - channels:history (Read messages)
   - chat:write (Send messages)
   - users:read (View users)
   - files:write (Upload files)
   ```

3. **Install to Workspace**
   ```
   OAuth & Permissions → Install to Workspace
   Copy "Bot User OAuth Token" (starts with xoxb-)
   ```

4. **Get Team ID**
   ```
   Visit: api.slack.com/methods/team.info/test
   Or check workspace settings
   ```

5. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "slack": {
     "enabled": true,
     "autoStart": true,
     "env": {
       "SLACK_BOT_TOKEN": "xoxb-your-token-here",
       "SLACK_TEAM_ID": "T01234567"
     }
   }
   ```

6. **Restart App**

#### Usage Examples
```
"Send a message to #general: Meeting at 3pm"
"List all Slack channels"
"Read recent messages from #engineering"
"Upload this file to #documents channel"
"Search for messages containing 'budget'"
"Post to #announcements: New feature released!"
```

#### Best Practices
- Invite bot to channels before sending
- Use specific channel names
- Respect workspace guidelines

---

### 📄 Google Drive Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 10 minutes

#### Capabilities
- Read Drive files
- Upload files
- List files and folders
- Search files
- Share files

#### Setup Instructions

1. **Create Google Cloud Project**
   ```
   Visit: console.cloud.google.com
   Create new project: "HJ Chat MCP"
   ```

2. **Enable Google Drive API**
   ```
   APIs & Services → Library
   Search: "Google Drive API"
   Click Enable
   ```

3. **Create OAuth Consent Screen**
   ```
   APIs & Services → OAuth consent screen
   User Type: External
   App name: HJ Chat Desktop
   Add scope: https://www.googleapis.com/auth/drive
   Add test user: your@gmail.com
   ```

4. **Create OAuth Client**
   ```
   APIs & Services → Credentials
   Create OAuth client ID → Desktop app
   Download JSON credentials
   ```

5. **Get Refresh Token**

   Create `get_google_token.py`:
   ```python
   from google_auth_oauthlib.flow import InstalledAppFlow

   SCOPES = ['https://www.googleapis.com/auth/drive']
   flow = InstalledAppFlow.from_client_secrets_file(
       'client_secret.json', scopes=SCOPES
   )
   creds = flow.run_local_server(port=0)

   print(f"Client ID: {creds.client_id}")
   print(f"Client Secret: {creds.client_secret}")
   print(f"Refresh Token: {creds.refresh_token}")
   ```

   Run:
   ```bash
   pip install google-auth-oauthlib
   python get_google_token.py
   ```

6. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "google-drive": {
     "enabled": true,
     "autoStart": true,
     "env": {
       "GOOGLE_CLIENT_ID": "123456789-xxxxx.apps.googleusercontent.com",
       "GOOGLE_CLIENT_SECRET": "GOCSPX-xxxxxxxxxxxxxxxxxxxx",
       "GOOGLE_REFRESH_TOKEN": "1//0xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
     }
   }
   ```

7. **Restart App**

#### Usage Examples
```
"List my Google Drive files"
"Read the file 'Budget 2024.xlsx' from Drive"
"Upload this file to my Google Drive"
"Search Drive for documents containing 'proposal'"
"Share file.pdf with john@example.com"
"Create a new folder called 'Projects' in Drive"
```

#### File Types Supported
- Documents, Sheets, Slides
- PDFs, images, videos
- Any file type

---

### 🔍 Brave Search Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 2 minutes

#### Capabilities
- Web search
- News search
- Image search
- Privacy-focused (no tracking)

#### Setup Instructions

1. **Get API Key**
   ```
   Visit: https://brave.com/search/api/
   Sign up or log in
   Choose plan:
   - Free: 2,000 queries/month
   - Paid: More queries
   Create API key
   ```

2. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "brave-search": {
     "enabled": true,
     "autoStart": true,
     "env": {
       "BRAVE_API_KEY": "BSAxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
     }
   }
   ```

3. **Restart App**

#### Usage Examples
```
"Search the web for latest AI news"
"Find information about Python asyncio"
"Search for images of neural networks"
"What are the latest news about SpaceX?"
"Search for 'how to deploy docker containers'"
```

#### Rate Limits
- Free: 2,000 queries/month
- ~66 searches per day
- Resets monthly

---

### ⚡ Everything Server (Windows)

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 5 minutes

#### Capabilities
- Ultra-fast file search
- Instant results
- Regex search
- Advanced filters
- Much faster than Windows Search

#### Setup Instructions

1. **Install Everything**
   ```batch
   REM Automated installation
   INSTALL-EVERYTHING.bat

   REM Or manual:
   REM Download from: https://www.voidtools.com/
   REM Install as Windows service
   REM Let it index (1-2 minutes)
   ```

2. **Enable MCP**
   ```batch
   enable-everything-mcp.bat
   ```

3. **Restart App**

#### Usage Examples
```
"Find all PDF files"
"Search for files modified today"
"Find files containing 'report' in filename"
"Show me all .docx files in Documents"
"Find large files over 100MB"
"Search for files created this week"
```

#### Performance
- Searches millions of files instantly
- Results in <1 second
- Real-time index updates

#### WSL Note
- Works from WSL
- Searches Windows filesystem
- Requires Everything running in Windows

---

### ☁️📱 OneDrive Cloud Server

**Status**: ⚠️ **Needs Setup**
**Setup Time**: 10 minutes

#### Capabilities
- Direct cloud access
- Works without local sync
- Share files
- Access from anywhere

#### Setup Instructions

1. **Register Azure App**
   ```
   Visit: portal.azure.com
   Azure Active Directory → App registrations
   New registration:
   - Name: HJ Chat OneDrive
   - Account type: Personal Microsoft accounts
   - Redirect URI: http://localhost:8080/auth/callback
   Copy Application (client) ID
   ```

2. **Create Client Secret**
   ```
   Certificates & secrets → New client secret
   Description: HJ Chat Desktop
   Expires: 24 months
   Copy secret value
   ```

3. **Add Permissions**
   ```
   API permissions → Add permission
   Microsoft Graph → Delegated permissions:
   - Files.ReadWrite
   - Files.ReadWrite.All
   - offline_access
   Grant admin consent
   ```

4. **Get Refresh Token**

   Create `get_onedrive_token.py`:
   ```python
   import webbrowser
   import requests
   from http.server import HTTPServer, BaseHTTPRequestHandler
   from urllib.parse import urlparse, parse_qs

   CLIENT_ID = "your-client-id"
   CLIENT_SECRET = "your-secret"
   REDIRECT_URI = "http://localhost:8080/auth/callback"

   # Authorization URL
   auth_url = f"https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id={CLIENT_ID}&response_type=code&redirect_uri={REDIRECT_URI}&scope=Files.ReadWrite%20Files.ReadWrite.All%20offline_access"

   print("Opening browser...")
   webbrowser.open(auth_url)

   # Capture code
   class Handler(BaseHTTPRequestHandler):
       auth_code = None
       def do_GET(self):
           query = urlparse(self.path).query
           params = parse_qs(query)
           if 'code' in params:
               Handler.auth_code = params['code'][0]
               self.send_response(200)
               self.end_headers()
               self.wfile.write(b"Success! Close this window.")
       def log_message(self, format, *args): pass

   server = HTTPServer(('localhost', 8080), Handler)
   server.handle_request()

   # Exchange for tokens
   token_url = "https://login.microsoftonline.com/common/oauth2/v2.0/token"
   data = {
       'client_id': CLIENT_ID,
       'client_secret': CLIENT_SECRET,
       'code': Handler.auth_code,
       'redirect_uri': REDIRECT_URI,
       'grant_type': 'authorization_code'
   }

   response = requests.post(token_url, data=data)
   tokens = response.json()

   print(f"Refresh Token: {tokens['refresh_token']}")
   ```

   Run:
   ```bash
   pip install requests
   python get_onedrive_token.py
   ```

5. **Update Configuration**
   Edit `mcp-config.json`:
   ```json
   "onedrive-cloud": {
     "enabled": true,
     "autoStart": true,
     "env": {
       "ONEDRIVE_CLIENT_ID": "your-client-id",
       "ONEDRIVE_CLIENT_SECRET": "your-secret",
       "ONEDRIVE_REFRESH_TOKEN": "your-refresh-token"
     }
   }
   ```

6. **Restart App**

#### Usage Examples
```
"List my OneDrive files"
"Upload this file to OneDrive"
"Download report.pdf from OneDrive"
"Share budget.xlsx with john@example.com"
"Create a folder in OneDrive called 'Archive'"
```

#### OneDrive Local vs Cloud

| Feature | Local | Cloud |
|---------|-------|-------|
| Speed | ⚡ Fast | 🌐 Internet-dependent |
| Offline | ✅ Yes | ❌ No |
| Sync Required | ✅ Yes | ❌ No |
| Sharing | ❌ No | ✅ Yes |
| Setup | ⚡ Easy | 🔧 Complex |

**Recommendation**: Use Local for most tasks, Cloud for sharing.

---

## Usage Examples

### File Management

```
# Local files
"Show me all Python files in my Projects folder"
"Create a backup of important-file.txt"
"Find files larger than 50MB"

# OneDrive
"List recent files in OneDrive"
"Copy project.zip to OneDrive"

# Everything search (Windows)
"Find all Excel files modified this month"
"Search for documents containing 'budget'"
```

### Web & Research

```
# Brave Search
"Search for latest React tutorials"
"Find news about artificial intelligence"

# Puppeteer
"Take a screenshot of my company website"
"Scrape product prices from example.com"
"Check if example.com is online"
```

### Development

```
# GitHub
"Show issues in my-repo marked as 'bug'"
"List my repositories sorted by stars"
"Create branch 'feature-login' in my-repo"

# PostgreSQL
"Show all users with role 'admin'"
"Count total orders in the database"
"Query customers who signed up this month"
```

### Communication

```
# Slack
"Post to #engineering: Code review needed"
"Read recent messages from #support"
"Upload deployment-log.txt to #ops"
```

### Cloud Storage

```
# Google Drive
"List folders in my Drive"
"Upload report.pdf to Drive/Documents"
"Search Drive for 'Q3 analysis'"

# OneDrive Cloud
"Share presentation.pptx with team@company.com"
"Download latest version of contract.docx"
```

### AI Enhancement

```
# Sequential Thinking
"Plan a website redesign project"
"Break down how to learn machine learning"
"Analyze pros and cons of microservices"

# Memory
"Remember my favorite programming language is Python"
"Store: Team standup is every Monday 9am"
"What programming language do I prefer?"
```

---

## Advanced Configuration

### Environment Variables

Instead of storing credentials in `mcp-config.json`, use environment variables:

**Windows (PowerShell)**:
```powershell
$env:GITHUB_TOKEN = "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
$env:SLACK_BOT_TOKEN = "xoxb-xxxxxxxxxxxx"
```

**Linux/WSL**:
```bash
export GITHUB_TOKEN="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export SLACK_BOT_TOKEN="xoxb-xxxxxxxxxxxx"
```

**mcp-config.json**:
```json
"github": {
  "enabled": true,
  "env": {
    "GITHUB_TOKEN": "${GITHUB_TOKEN}"
  }
}
```

### Custom Server Paths

Add custom filesystem paths:

```json
"custom-projects": {
  "name": "Projects Folder",
  "command": "npx",
  "args": ["-y", "@modelcontextprotocol/server-filesystem", "C:\\Users\\ASHSS\\Projects"],
  "enabled": true,
  "autoStart": true
}
```

### Rate Limiting

Configure API rate limits:

```json
"security": {
  "rateLimit": {
    "enabled": true,
    "maxRequests": 100,    // Requests per window
    "windowMs": 60000      // 1 minute window
  }
}
```

### Logging

Configure MCP logging:

```json
"features": {
  "logging": {
    "enabled": true,
    "level": "info",       // debug, info, warn, error
    "file": "mcp.log"
  }
}
```

### Security Sandbox

Control which commands can be executed:

```json
"security": {
  "sandbox": {
    "enabled": true,
    "allowedCommands": [
      "npx",
      "node",
      "python"
    ],
    "blockedPaths": [
      "C:\\Windows\\System32",
      "C:\\Program Files"
    ]
  }
}
```

---

## Troubleshooting

### MCP Bridge Not Starting

**Symptom**: No MCP servers available

**Solutions**:
```bash
# Check if bridge is running
# Should see: [MCP Bridge] MCP Bridge Server listening on ws://localhost:8766/mcp

# Check port conflicts
netstat -ano | findstr :8766

# Restart desktop app
# MCP Bridge auto-starts with app
```

### Server Won't Enable

**Symptom**: Server shows as disabled

**Solutions**:
1. Check `mcp-config.json` syntax
2. Verify credentials are correct
3. Check server logs in `mcp.log`
4. Restart app after config changes

### Authentication Errors

**GitHub**:
- Verify token has 'repo' scope
- Check token hasn't expired
- Regenerate token if needed

**Google/OneDrive**:
- Verify OAuth redirect URI matches exactly
- Check refresh token is valid
- Ensure required scopes are granted

**Slack**:
- Verify bot is installed in workspace
- Check bot has required permissions
- Ensure bot is invited to channels

### Performance Issues

**npx Slow**:
- First run downloads packages (expected)
- Subsequent runs use cache (fast)
- Check internet connection

**Puppeteer Timeout**:
- Some sites may be slow to load
- Increase timeout in config
- Check internet connection

### File Access Denied

**Solution**:
- Check file permissions
- Verify path is within allowed directories
- Check if file is locked by another program

### Connection Timeouts

**Solutions**:
```json
"features": {
  "reconnect": true,
  "reconnectDelay": 5000,
  "maxReconnectAttempts": 10
}
```

---

## Best Practices

### Security

1. **Never commit credentials** to Git
   ```bash
   # Add to .gitignore
   echo "mcp-config.json" >> .gitignore
   ```

2. **Use environment variables** for production
3. **Rotate API keys** regularly
4. **Minimum permissions** - only grant what's needed
5. **Review logs** for suspicious activity

### Performance

1. **Disable unused servers** to save resources
2. **Use local servers** (filesystem) when possible
3. **Cache results** for repeated queries
4. **Batch operations** instead of many small requests

### Organization

1. **Name servers clearly** for easy identification
2. **Document custom configurations**
3. **Keep backups** of working configs
4. **Test changes** in development first

### Usage

1. **Be specific** in requests
   - ❌ "Search files"
   - ✅ "Find PDF files in Documents modified today"

2. **Use correct server** for task
   - Files → Filesystem/OneDrive
   - Search → Brave/Everything
   - Code → GitHub

3. **Check server status** if requests fail

4. **Monitor rate limits** for API services

---

## Appendix

### Files Reference

- `mcp-config.json` - Server configuration
- `mcp.log` - Server logs
- `INSTALL-EVERYTHING.bat` - Everything installer
- `enable-everything-mcp.bat` - Enable Everything MCP
- `MCP-SETUP-GUIDE.md` - Detailed setup guide
- `MCP-STATUS-REPORT.md` - Current status report

### External Resources

- MCP Protocol: https://modelcontextprotocol.io/
- MCP Servers: https://github.com/modelcontextprotocol/servers
- GitHub Tokens: https://github.com/settings/tokens
- Google Cloud Console: https://console.cloud.google.com/
- Azure Portal: https://portal.azure.com/
- Slack Apps: https://api.slack.com/apps
- Brave Search API: https://brave.com/search/api/
- Everything Search: https://www.voidtools.com/

### Support

- Documentation: This file
- Setup Guide: MCP-SETUP-GUIDE.md
- Status Report: MCP-STATUS-REPORT.md
- Logs: mcp.log

---

## Quick Reference Card

### Currently Active (5 servers)

| Server | Command Example |
|--------|----------------|
| 📁 Filesystem | "List files in Documents" |
| 🧠 Memory | "Remember my deadline is Oct 15" |
| 🤖 Puppeteer | "Screenshot https://github.com" |
| 🧩 Sequential | "Plan project step by step" |
| ☁️ OneDrive Local | "List OneDrive files" |

### Setup Time Estimates

| Server | Time | Complexity |
|--------|------|------------|
| Everything | 5 min | ⚡ Easy |
| GitHub | 2 min | ⚡ Easy |
| Brave Search | 2 min | ⚡ Easy |
| Slack | 5 min | 🔧 Medium |
| Google Drive | 10 min | 🔧 Medium |
| OneDrive Cloud | 10 min | 🔧 Medium |
| PostgreSQL | 10 min | 🔧 Medium |

### Common Commands

```bash
# File operations
"List files in [folder]"
"Create file [name]"
"Read file [path]"

# Web operations
"Screenshot [url]"
"Search for [query]"

# GitHub operations
"List my repos"
"Show issues in [repo]"

# Memory operations
"Remember [information]"
"What did I say about [topic]?"
```

---

**Documentation Complete** ✅

*All 12 MCP servers documented with setup instructions, usage examples, and best practices.*

**Last Updated**: October 2, 2025
**Version**: 2.0
