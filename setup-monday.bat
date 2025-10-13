@echo off
REM Monday.com Setup - Semi-Automatic
REM Sets up Monday.com workspace integration

echo ========================================
echo Monday.com Workspace Setup
echo ========================================
echo.

cd /d "%~dp0"

echo This will help you connect to your Monday.com workspace.
echo.
echo What you'll need:
echo   - Monday.com account
echo   - API Token (personal or app-based)
echo.
echo Press any key to continue...
pause >nul

echo.
echo ========================================
echo Step 1: Get Your Monday.com API Token
echo ========================================
echo.
echo Choose your token type:
echo   1. Personal API Token (Quick setup - recommended for testing)
echo   2. App-based Token (More secure - recommended for production)
echo.

set /p TOKEN_TYPE="Select token type (1 or 2): "

if "%TOKEN_TYPE%"=="1" goto personal_token
if "%TOKEN_TYPE%"=="2" goto app_token

echo Invalid choice
pause
exit /b 1

:personal_token
echo.
echo ========================================
echo Personal API Token Setup
echo ========================================
echo.
echo I'll open the Monday.com token page for you.
echo.
echo Steps to get your Personal API Token:
echo   1. Click your profile picture (bottom left)
echo   2. Select "Developers"
echo   3. Click "My Access Tokens"
echo   4. Click "Generate" or "Show" for existing token
echo   5. Copy the token (starts with "eyJ...")
echo.
echo Press any key to open Monday.com...
pause >nul

REM Open Monday.com developers page
start https://monday.com/

echo.
echo After logging in, navigate to:
echo   Profile Picture ^> Developers ^> My Access Tokens
echo.
goto get_token

:app_token
echo.
echo ========================================
echo App-based Token Setup
echo ========================================
echo.
echo I'll open the Monday.com Apps page for you.
echo.
echo Steps to create an App and get token:
echo   1. Go to monday.com/developers
echo   2. Click "Build" or "Create App"
echo   3. Give your app a name (e.g., "HJ Chat Assistant")
echo   4. Go to "OAuth & Permissions"
echo   5. Add required scopes:
echo      - boards:read (view boards)
echo      - boards:write (create/update items)
echo      - users:read (view users)
echo   6. Install app to your workspace
echo   7. Copy the access token
echo.
echo Press any key to open Monday.com Developers...
pause >nul

REM Open Monday.com developers page
start https://monday.com/developers/apps

echo.
goto get_token

:get_token
echo ========================================
echo Enter Your Token
echo ========================================
echo.

set /p API_TOKEN="Paste your Monday.com API token here: "

if not defined API_TOKEN (
    echo ERROR: No token provided
    pause
    exit /b 1
)

REM Validate token format (Monday.com tokens typically start with "eyJ")
echo %API_TOKEN% | findstr /R "^eyJ" >nul
if %errorLevel% neq 0 (
    echo WARNING: Token doesn't look like a Monday.com token
    echo Monday.com tokens typically start with "eyJ"
    echo.
    set /p CONTINUE="Continue anyway? (Y/N): "
    if /i not "%CONTINUE%"=="Y" exit /b 1
)

echo.
echo ========================================
echo Optional: Workspace Configuration
echo ========================================
echo.

set /p WORKSPACE_NAME="Enter your Monday.com workspace name (optional, press Enter to skip): "

echo.
echo ========================================
echo Updating Configuration
echo ========================================
echo.

REM Backup config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update config with PowerShell
if defined WORKSPACE_NAME (
    powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.monday.enabled = $true; $json.servers.monday.autoStart = $true; $json.servers.monday.env.MONDAY_API_TOKEN = '%API_TOKEN%'; $json.servers.monday.env.MONDAY_WORKSPACE = '%WORKSPACE_NAME%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"
) else (
    powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.monday.enabled = $true; $json.servers.monday.autoStart = $true; $json.servers.monday.env.MONDAY_API_TOKEN = '%API_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"
)

if %errorLevel% equ 0 (
    echo ✓ Configuration updated!
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo Monday.com is now connected!
    echo.
    if defined WORKSPACE_NAME (
        echo Workspace: %WORKSPACE_NAME%
    )
    echo.
    echo Next steps:
    echo   1. Restart HJ Chat Desktop
    echo   2. Try these commands:
    echo      "List my Monday.com boards"
    echo      "Create a new item in board [board name]"
    echo      "Show me tasks assigned to me"
    echo      "Update item status to Done"
    echo      "Add a new column to board [board name]"
    echo      "Show board structure"
    echo.
    echo What you can do with Monday.com MCP:
    echo   ✓ List and search boards
    echo   ✓ Create and update items
    echo   ✓ Manage columns and statuses
    echo   ✓ Assign tasks to team members
    echo   ✓ Add updates and comments
    echo   ✓ Query board data
    echo   ✓ Automate workflows
    echo.
    echo SECURITY:
    echo   - API token is stored in mcp-config.json
    echo   - Never commit this file to Git!
    echo   - Use app tokens (not personal) for production
    echo   - Review app permissions regularly
    echo.
    echo API Documentation:
    echo   https://developer.monday.com/api-reference/docs
    echo.
) else (
    echo ERROR: Failed to update configuration
    pause
    exit /b 1
)

pause
