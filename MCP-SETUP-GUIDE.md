# MCP Servers Setup Guide

Complete guide to setting up and enabling all 13 MCP (Model Context Protocol) servers in HJ Chat Desktop.

---

## Quick Overview

**Currently Enabled (6 servers):**
- ✅ Filesystem - Local file access
- ✅ Memory - Conversation context storage
- ✅ GitHub - Repository integration
- ✅ Puppeteer - Web automation
- ✅ Sequential Thinking - Enhanced reasoning
- ✅ OneDrive Local - OneDrive folder access

**Available to Enable (7 servers):**
- ⚙️ PostgreSQL - Database connections
- ⚙️ Slack - Workspace integration
- ⚙️ Google Drive - Cloud storage
- ⚙️ Brave Search - Web search
- ⚙️ Everything Search - Windows file search
- ⚙️ OneDrive Cloud - Cloud API access
- ⚙️ Monday.com - Project management

---

## How to Enable a Server

### Method 1: Edit Configuration File (Recommended)

1. Open `mcp-config.json` in the app folder
2. Find the server you want to enable
3. Change `"enabled": false` to `"enabled": true`
4. Add required credentials (see server-specific guides below)
5. Save the file
6. Restart the app

### Method 2: Use In-App Editor

1. Open HJ Chat Desktop
2. Click 🔌 MCP button (top right)
3. Click "Edit Configuration"
4. Modify the JSON
5. Click Save
6. Restart the app

---

## Server-Specific Setup Guides

## 1. PostgreSQL Database 🗄️

**What it does:** Connect to PostgreSQL databases, run queries, manage data

**Prerequisites:**
- PostgreSQL server installed (local or remote)
- Database credentials

**Setup Steps:**

1. Get your database connection details
2. Edit mcp-config.json - change "enabled": false to "enabled": true
3. Update connection string and credentials
4. Restart app and click Connect

**Example mcp-config.json:**
```json
"postgres": {
  "enabled": true,
  "env": {
    "PGUSER": "your_username",
    "PGPASSWORD": "your_password",
    "PGHOST": "localhost",
    "PGPORT": "5432",
    "PGDATABASE": "your_database"
  }
}
```

---

## 2. Slack Workspace 💬

**What it does:** Send messages, read channels, manage Slack workspace

**Setup Steps:**

1. Go to https://api.slack.com/apps
2. Create new app "HJ Chat MCP"
3. Add OAuth scopes: chat:write, channels:read, channels:history
4. Install to workspace
5. Copy Bot User OAuth Token (starts with xoxb-)
6. Update mcp-config.json with token

**Example:**
```json
"slack": {
  "enabled": true,
  "env": {
    "SLACK_BOT_TOKEN": "xoxb-your-token-here",
    "SLACK_TEAM_ID": "YOUR_TEAM_ID"
  }
}
```

---

## 3. Google Drive 📄

**What it does:** Access, search, and manage Google Drive files

**Setup Steps:**

1. Go to https://console.cloud.google.com/
2. Create project and enable Google Drive API
3. Create OAuth 2.0 credentials (Desktop app)
4. Use OAuth Playground to get refresh token
5. Update mcp-config.json

**Example:**
```json
"google-drive": {
  "enabled": true,
  "env": {
    "GOOGLE_CLIENT_ID": "your-id.apps.googleusercontent.com",
    "GOOGLE_CLIENT_SECRET": "your-secret",
    "GOOGLE_REFRESH_TOKEN": "your-token"
  }
}
```

---

## 4. Brave Search 🔍

**What it does:** Web search, news, images

**Setup Steps:**

1. Go to https://brave.com/search/api/
2. Sign up (2000 free queries/month)
3. Get API key
4. Update mcp-config.json

**Example:**
```json
"brave-search": {
  "enabled": true,
  "env": {
    "BRAVE_API_KEY": "BSA_your_key_here"
  }
}
```

---

## 5. Everything Search (Windows) ⚡

**What it does:** Ultra-fast Windows file search

**Setup Steps:**

1. Download from https://www.voidtools.com/
2. Install and run Everything
3. Enable HTTP Server in Everything settings
4. Update mcp-config.json

**Example:**
```json
"everything": {
  "enabled": true,
  "env": {}
}
```

Note: Much faster than Windows search!

---

## 6. Monday.com 📋

**What it does:** Manage Monday.com boards and tasks

**Setup Steps:**

1. Log in to Monday.com
2. Profile > Developers > My Access Tokens
3. Generate token
4. Update mcp-config.json

**Example:**
```json
"monday": {
  "enabled": true,
  "env": {
    "MONDAY_API_TOKEN": "your_token_here"
  }
}
```

---

## Troubleshooting

### Server won't connect
- Check credentials are correct
- Check internet connection
- Press F12 in app to see errors

### Server shows "Disconnected"
- Restart the app
- Click "Connect" manually
- Check if service is running (PostgreSQL, Everything)

### "Enable server first" message
- Edit mcp-config.json
- Change "enabled": false to "enabled": true
- Restart app

---

## Security Tips

1. Never commit mcp-config.json to public repos
2. Rotate API keys every 3-6 months
3. Only grant minimum necessary permissions
4. Keep backups of config in secure location

---

## Quick Reference

Enable a server:
```json
"server-name": {
  "enabled": true,
  "autoStart": true
}
```

Disable a server:
```json
"server-name": {
  "enabled": false
}
```

---

*Created: October 2, 2025*
