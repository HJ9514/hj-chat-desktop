@echo off
REM GitHub MCP Integration Setup
REM Quick setup script for enabling GitHub MCP server

echo ========================================
echo GitHub MCP Integration Setup
echo ========================================
echo.

cd /d "%~dp0"

echo This script will help you enable GitHub integration in HJ Chat.
echo.
echo You'll need a GitHub Personal Access Token with 'repo' scope.
echo.
echo Step 1: Generate GitHub Token
echo.
echo 1. Visit: https://github.com/settings/tokens
echo 2. Click "Generate new token (classic)"
echo 3. Name: HJ Chat Desktop
echo 4. Expiration: Choose duration (90 days recommended)
echo 5. Select scopes:
echo    ✓ repo (Full control of private repositories)
echo    ✓ read:org (Read organization info)
echo    ✓ user (Read user profile data)
echo 6. Click "Generate token"
echo 7. COPY THE TOKEN IMMEDIATELY (shown only once)
echo.

echo Press any key to open GitHub tokens page in your browser...
pause >nul
start https://github.com/settings/tokens
echo.

echo After generating your token, paste it below:
echo.
set /p GITHUB_TOKEN="Enter your GitHub token (ghp_xxxxxxxxxxxxxxxxxxxxx): "

if "%GITHUB_TOKEN%"=="" (
    echo ERROR: No token entered
    pause
    exit /b 1
)

REM Validate token format (basic check)
echo %GITHUB_TOKEN% | findstr /R "^ghp_[a-zA-Z0-9]*$" >nul
if %errorLevel% neq 0 (
    echo.
    echo WARNING: Token doesn't look like a GitHub token (should start with ghp_)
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

REM Enable GitHub MCP using PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.github.enabled = $true; $json.servers.github.autoStart = $true; $json.servers.github.env.GITHUB_TOKEN = '%GITHUB_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ GitHub MCP enabled
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo GitHub integration is now enabled.
    echo.
    echo Next steps:
    echo 1. Restart HJ Chat Desktop
    echo 2. Try these commands:
    echo    "List my GitHub repositories"
    echo    "Show issues in [repo-name]"
    echo    "Search for 'bug' in my repos"
    echo.
    echo Your token is stored in mcp-config.json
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
