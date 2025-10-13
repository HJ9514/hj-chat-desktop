@echo off
REM Brave Search MCP Integration Setup
REM Quick setup script for enabling Brave Search MCP server

echo ========================================
echo Brave Search MCP Integration Setup
echo ========================================
echo.

cd /d "%~dp0"

echo This script will help you enable Brave Search in HJ Chat.
echo.
echo You'll need a Brave Search API key.
echo.
echo Step 1: Get Brave Search API Key
echo.
echo 1. Visit: https://brave.com/search/api/
echo 2. Click "Get Started" or "Sign Up"
echo 3. Create account or log in
echo 4. Choose plan:
echo    - Free: 2,000 queries/month (66 per day)
echo    - Data for AI: $5/month (10,000 queries)
echo 5. Create API key
echo 6. Copy the API key
echo.

echo Press any key to open Brave Search API page in your browser...
pause >nul
start https://brave.com/search/api/
echo.

echo After getting your API key, paste it below:
echo.
set /p BRAVE_KEY="Enter your Brave API key (BSAxxxxxxxxxxxxxxxxxxxxx): "

if "%BRAVE_KEY%"=="" (
    echo ERROR: No API key entered
    pause
    exit /b 1
)

REM Validate key format (basic check)
echo %BRAVE_KEY% | findstr /R "^BSA[a-zA-Z0-9_-]*$" >nul
if %errorLevel% neq 0 (
    echo.
    echo WARNING: Key doesn't look like a Brave API key (should start with BSA)
    echo Continue anyway? (Y/N)
    set /p CONTINUE="> "
    if /i not "%CONTINUE%"=="Y" (
        echo Setup cancelled
        pause
        exit /b 1
    )
)

echo.
echo Step 2: Updating Configuration...

REM Backup current config
copy mcp-config.json mcp-config.json.backup >nul 2>&1
echo ✓ Configuration backed up

REM Enable Brave Search MCP using PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.'brave-search'.enabled = $true; $json.servers.'brave-search'.autoStart = $true; $json.servers.'brave-search'.env.BRAVE_API_KEY = '%BRAVE_KEY%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ Brave Search MCP enabled
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo Brave Search integration is now enabled.
    echo.
    echo API Limits:
    echo - Free: 2,000 queries/month (~66/day)
    echo - Resets monthly
    echo.
    echo Next steps:
    echo 1. Restart HJ Chat Desktop
    echo 2. Try these commands:
    echo    "Search the web for latest AI news"
    echo    "Find information about Python asyncio"
    echo    "Search for images of neural networks"
    echo.
    echo Your API key is stored in mcp-config.json
    echo Keep it secure and never commit to Git!
    echo.
) else (
    echo ERROR: Failed to update configuration
    echo Please edit mcp-config.json manually
    echo.
    REM Restore backup
    if exist mcp-config.json.backup (
        copy mcp-config.json.backup mcp-config.json >nul 2>&1
    )
)

pause
