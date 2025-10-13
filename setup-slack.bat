@echo off
REM Slack Workspace Setup - Semi-Automatic
REM Guides user through Slack app creation

echo ========================================
echo Slack Workspace Setup
echo ========================================
echo.

cd /d "%~dp0"

REM Load user info if available
set "USER_EMAIL="
if exist "user-info.json" (
    for /f "tokens=2 delims=:, " %%i in ('findstr "userEmail" user-info.json') do (
        set "USER_EMAIL=%%i"
        set "USER_EMAIL=!USER_EMAIL:"=!"
    )
)

if defined USER_EMAIL (
    echo Detected email: %USER_EMAIL%
)

echo.
echo This will help you connect your Slack workspace to HJ Chat.
echo.
echo You'll need:
echo   - Admin access to a Slack workspace
echo   - Or permission to install apps
echo.

set /p CONTINUE="Continue? (Y/N): "
if /i not "%CONTINUE%"=="Y" exit /b 0

echo.
echo ========================================
echo Setup Steps
echo ========================================
echo.
echo 1. Create a Slack App
echo 2. Add Bot Token Scopes
echo 3. Install to Workspace
echo 4. Copy Bot Token
echo.
echo Press any key to start...
pause >nul

echo.
echo [Step 1/4] Creating Slack App...
echo.
echo Instructions:
echo   1. Click "Create New App"
echo   2. Select "From scratch"
echo   3. App Name: HJ Chat Desktop
echo   4. Pick your workspace from dropdown
echo   5. Click "Create App"
echo.
start https://api.slack.com/apps
echo.
pause

echo.
echo [Step 2/4] Adding Bot Permissions...
echo.
echo Instructions:
echo   1. In your app page, click "OAuth & Permissions" (left sidebar)
echo   2. Scroll to "Scopes" section
echo   3. Under "Bot Token Scopes", click "Add an OAuth Scope"
echo   4. Add these scopes (one by one):
echo      - channels:history    (Read messages in public channels)
echo      - channels:read       (View basic channel info)
echo      - chat:write         (Send messages)
echo      - files:read         (View files)
echo      - users:read         (View users)
echo      - groups:read        (View private channels)
echo      - im:read            (View direct messages)
echo      - mpim:read          (View group DMs)
echo.
pause

echo.
echo [Step 3/4] Installing to Workspace...
echo.
echo Instructions:
echo   1. Scroll to top of "OAuth & Permissions" page
echo   2. Click "Install to Workspace" (big green button)
echo   3. Review permissions
echo   4. Click "Allow"
echo   5. You'll see "Bot User OAuth Token"
echo.
pause

set /p BOT_TOKEN="Paste your Bot User OAuth Token (starts with xoxb-): "

if not defined BOT_TOKEN (
    echo ERROR: No token provided
    pause
    exit /b 1
)

REM Validate token format
echo %BOT_TOKEN% | findstr /R "^xoxb-" >nul
if %errorLevel% neq 0 (
    echo.
    echo WARNING: Token doesn't look like a Slack bot token
    echo Bot tokens should start with "xoxb-"
    echo.
    set /p CONTINUE2="Continue anyway? (Y/N): "
    if /i not "%CONTINUE2%"=="Y" exit /b 1
)

echo.
echo [Step 4/4] Getting Team ID...
echo.
echo We need your Slack Team ID (also called Workspace ID)
echo.
echo Instructions:
echo   1. Go to your Slack workspace in browser
echo   2. Look at the URL: https://app.slack.com/client/T0XXXXXXX/...
echo   3. The Team ID is the part starting with T (e.g., T0123ABCD)
echo.
echo OR:
echo   1. In Slack, click workspace name (top left)
echo   2. Click "Settings & administration" → "Workspace settings"
echo   3. Look at URL in browser
echo.

set /p TEAM_ID="Enter your Team ID (starts with T): "

if not defined TEAM_ID (
    echo ERROR: No Team ID provided
    pause
    exit /b 1
)

echo.
echo Updating Configuration...

REM Backup config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update config with PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.slack.enabled = $true; $json.servers.slack.autoStart = $true; $json.servers.slack.env.SLACK_BOT_TOKEN = '%BOT_TOKEN%'; $json.servers.slack.env.SLACK_TEAM_ID = '%TEAM_ID%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ Configuration updated!
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo Slack is now connected to your workspace!
    echo Team ID: %TEAM_ID%
    echo.
    echo Next steps:
    echo   1. Restart HJ Chat Desktop
    echo   2. Try these commands:
    echo      "List my Slack channels"
    echo      "Send message to #general: Hello from HJ Chat!"
    echo      "Read recent messages from #general"
    echo      "Search Slack for 'meeting notes'"
    echo.
    echo IMPORTANT:
    echo   - Invite the bot to channels you want to access:
    echo     /invite @HJ Chat Desktop
    echo   - Bot can only see channels it's invited to
    echo.
    echo Your credentials are stored securely in:
    echo   mcp-config.json
    echo.
    echo IMPORTANT: Never commit this file to Git!
    echo.
) else (
    echo ERROR: Failed to update configuration
    pause
    exit /b 1
)

pause
