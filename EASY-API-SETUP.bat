@echo off
REM Easy API Setup - User-Friendly MCP Configuration
REM Guides users through getting and configuring API keys

echo ========================================
echo Easy API Setup for HJ Chat Desktop
echo ========================================
echo.
echo This wizard will help you enable powerful features:
echo   - GitHub Integration (access repositories)
echo   - Brave Search (web search capabilities)
echo   - Monday.com (project management)
echo.
echo Total time: 5-10 minutes
echo.
pause

cd /d "%~dp0"

REM Check if config exists
if not exist "mcp-config.json" (
    echo ERROR: mcp-config.json not found
    pause
    exit /b 1
)

:main_menu
cls
echo ========================================
echo Choose Service to Set Up
echo ========================================
echo.
echo Current Status:
powershell -Command "$json = Get-Content mcp-config.json | ConvertFrom-Json; if($json.servers.github.enabled){'  [X] GitHub'} else {'  [ ] GitHub'}; if($json.servers.'brave-search'.enabled){'  [X] Brave Search'} else {'  [ ] Brave Search'}; if($json.servers.monday.enabled){'  [X] Monday.com'} else {'  [ ] Monday.com'}"
echo.
echo ----------------------------------------
echo.
echo   1. GitHub Integration
echo   2. Brave Search
echo   3. Monday.com
echo   4. All Three (Quick Setup)
echo   Q. Quit
echo.
set /p CHOICE="Select option (1-4, Q): "

if /i "%CHOICE%"=="1" goto setup_github
if /i "%CHOICE%"=="2" goto setup_brave
if /i "%CHOICE%"=="3" goto setup_monday
if /i "%CHOICE%"=="4" goto setup_all
if /i "%CHOICE%"=="Q" exit /b 0

echo Invalid choice
pause
goto main_menu

:setup_github
cls
echo ========================================
echo GitHub Integration Setup
echo ========================================
echo.
echo Step 1: Get Your GitHub Token
echo.
echo I'll open GitHub for you. Follow these steps:
echo.
echo   1. Click "Generate new token (classic)"
echo   2. Name it: "HJ Chat Desktop"
echo   3. Select scopes:
echo      - [X] repo (all repo permissions)
echo      - [X] user (read user data)
echo   4. Click "Generate token" at bottom
echo   5. COPY THE TOKEN (starts with ghp_ or github_pat_)
echo.
pause

start https://github.com/settings/tokens

echo.
echo ========================================
echo Step 2: Paste Your Token
echo ========================================
echo.
set /p GITHUB_TOKEN="Paste your GitHub token here: "

if not defined GITHUB_TOKEN (
    echo ERROR: No token provided
    pause
    goto main_menu
)

REM Validate token format
echo %GITHUB_TOKEN% | findstr /R "^ghp_\|^github_pat_" >nul
if %errorLevel% neq 0 (
    echo WARNING: Token doesn't look like a GitHub token
    echo Expected format: ghp_... or github_pat_...
    set /p CONTINUE="Continue anyway? (Y/N): "
    if /i not "%CONTINUE%"=="Y" goto main_menu
)

REM Backup and update
copy mcp-config.json mcp-config.json.backup >nul 2>&1

powershell -Command "$json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.github.enabled = $true; $json.servers.github.autoStart = $true; $json.servers.github.env.GITHUB_TOKEN = '%GITHUB_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json"

if %errorLevel% equ 0 (
    echo.
    echo ✓ GitHub configured successfully!
    echo.
) else (
    echo ERROR: Configuration failed
    pause
)

pause
goto main_menu

:setup_brave
cls
echo ========================================
echo Brave Search Setup
echo ========================================
echo.
echo Step 1: Get Your Brave API Key
echo.
echo I'll open Brave Search API page. Follow these steps:
echo.
echo   1. Click "Get Started" or "Sign Up"
echo   2. Create a free account (2,000 queries/month)
echo   3. Go to dashboard
echo   4. Find your API key (starts with BSA)
echo   5. COPY THE KEY
echo.
pause

start https://brave.com/search/api/

echo.
echo Alternative: If already signed up, go to dashboard:
start https://api.search.brave.com/app/dashboard

echo.
echo ========================================
echo Step 2: Paste Your API Key
echo ========================================
echo.
set /p BRAVE_KEY="Paste your Brave API key here: "

if not defined BRAVE_KEY (
    echo ERROR: No key provided
    pause
    goto main_menu
)

REM Validate key format
echo %BRAVE_KEY% | findstr /R "^BSA" >nul
if %errorLevel% neq 0 (
    echo WARNING: Key doesn't look like a Brave API key
    echo Expected format: BSA...
    set /p CONTINUE="Continue anyway? (Y/N): "
    if /i not "%CONTINUE%"=="Y" goto main_menu
)

REM Backup and update
copy mcp-config.json mcp-config.json.backup >nul 2>&1

powershell -Command "$json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.'brave-search'.enabled = $true; $json.servers.'brave-search'.autoStart = $true; $json.servers.'brave-search'.env.BRAVE_API_KEY = '%BRAVE_KEY%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json"

if %errorLevel% equ 0 (
    echo.
    echo ✓ Brave Search configured successfully!
    echo.
) else (
    echo ERROR: Configuration failed
    pause
)

pause
goto main_menu

:setup_monday
cls
echo ========================================
echo Monday.com Setup
echo ========================================
echo.
echo Step 1: Get Your Monday.com Token
echo.
echo I'll open Monday.com. Follow these steps:
echo.
echo   1. Log in to your Monday.com account
echo   2. Click your profile picture (bottom left)
echo   3. Select "Developers"
echo   4. Click "My Access Tokens"
echo   5. Click "Generate" or "Show" existing token
echo   6. COPY THE TOKEN (starts with eyJ)
echo.
pause

start https://monday.com/

echo.
echo ========================================
echo Step 2: Paste Your Token
echo ========================================
echo.
set /p MONDAY_TOKEN="Paste your Monday.com token here: "

if not defined MONDAY_TOKEN (
    echo ERROR: No token provided
    pause
    goto main_menu
)

REM Validate token format
echo %MONDAY_TOKEN% | findstr /R "^eyJ" >nul
if %errorLevel% neq 0 (
    echo WARNING: Token doesn't look like a Monday.com token
    echo Expected format: eyJ...
    set /p CONTINUE="Continue anyway? (Y/N): "
    if /i not "%CONTINUE%"=="Y" goto main_menu
)

REM Backup and update
copy mcp-config.json mcp-config.json.backup >nul 2>&1

powershell -Command "$json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.monday.enabled = $true; $json.servers.monday.autoStart = $true; $json.servers.monday.env.MONDAY_API_TOKEN = '%MONDAY_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json"

if %errorLevel% equ 0 (
    echo.
    echo ✓ Monday.com configured successfully!
    echo.
) else (
    echo ERROR: Configuration failed
    pause
)

pause
goto main_menu

:setup_all
cls
echo ========================================
echo Quick Setup - All Three Services
echo ========================================
echo.
echo This will guide you through setting up:
echo   1. GitHub Integration
echo   2. Brave Search
echo   3. Monday.com
echo.
echo Total time: ~10 minutes
echo.
echo I'll open all the pages you need, then you'll
echo paste the credentials one by one.
echo.
pause

echo Opening GitHub token page...
start https://github.com/settings/tokens
timeout /t 2 /nobreak >nul

echo Opening Brave Search API page...
start https://brave.com/search/api/
timeout /t 2 /nobreak >nul

echo Opening Monday.com...
start https://monday.com/
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo All pages opened in your browser!
echo ========================================
echo.
echo Please get your credentials from each site:
echo.
echo   GitHub: https://github.com/settings/tokens
echo     - Generate new token (classic)
echo     - Select 'repo' and 'user' scopes
echo     - Copy token (ghp_ or github_pat_...)
echo.
echo   Brave Search: https://brave.com/search/api/
echo     - Sign up for free account
echo     - Dashboard ^> copy API key (BSA...)
echo.
echo   Monday.com: https://monday.com/
echo     - Profile ^> Developers ^> My Access Tokens
echo     - Generate or show token (eyJ...)
echo.
echo ========================================
echo.

REM Get GitHub token
echo [1/3] GitHub Token:
set /p GITHUB_TOKEN="Paste GitHub token: "
if not defined GITHUB_TOKEN (
    echo ERROR: No GitHub token provided
    pause
    goto main_menu
)

REM Get Brave key
echo.
echo [2/3] Brave Search API Key:
set /p BRAVE_KEY="Paste Brave API key: "
if not defined BRAVE_KEY (
    echo ERROR: No Brave key provided
    pause
    goto main_menu
)

REM Get Monday token
echo.
echo [3/3] Monday.com Token:
set /p MONDAY_TOKEN="Paste Monday.com token: "
if not defined MONDAY_TOKEN (
    echo ERROR: No Monday token provided
    pause
    goto main_menu
)

echo.
echo ========================================
echo Configuring All Services...
echo ========================================
echo.

REM Backup
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update all at once
powershell -Command "$json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.github.enabled = $true; $json.servers.github.autoStart = $true; $json.servers.github.env.GITHUB_TOKEN = '%GITHUB_TOKEN%'; $json.servers.'brave-search'.enabled = $true; $json.servers.'brave-search'.autoStart = $true; $json.servers.'brave-search'.env.BRAVE_API_KEY = '%BRAVE_KEY%'; $json.servers.monday.enabled = $true; $json.servers.monday.autoStart = $true; $json.servers.monday.env.MONDAY_API_TOKEN = '%MONDAY_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json"

if %errorLevel% equ 0 (
    echo ✓ GitHub configured
    echo ✓ Brave Search configured
    echo ✓ Monday.com configured
    echo.
    echo ========================================
    echo All Services Configured Successfully!
    echo ========================================
    echo.
    echo You can now use:
    echo   - "List my GitHub repositories"
    echo   - "Search the web for latest AI news"
    echo   - "Show my Monday.com boards"
    echo.
    echo Restart HJ Chat Desktop to activate.
    echo.
) else (
    echo ERROR: Configuration failed
)

pause
goto main_menu
