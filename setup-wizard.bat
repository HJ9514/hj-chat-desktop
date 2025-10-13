@echo off
REM HJ Chat Desktop - MCP Setup Wizard
REM Semi-automatic setup with email detection

setlocal enabledelayedexpansion

echo ========================================
echo HJ Chat Desktop - Setup Wizard
echo ========================================
echo.
echo This wizard will help you set up MCP servers
echo using your email accounts.
echo.

cd /d "%~dp0"

REM Detect user information
echo [Step 1/3] Detecting your information...
echo.

REM Get Windows username
set "WINDOWS_USER=%USERNAME%"
echo Your Windows username: %WINDOWS_USER%

REM Try to detect email from git config
set "USER_EMAIL="
set "USER_NAME="

for /f "tokens=*" %%i in ('git config --global user.email 2^>nul') do set "USER_EMAIL=%%i"
for /f "tokens=*" %%i in ('git config --global user.name 2^>nul') do set "USER_NAME=%%i"

if defined USER_EMAIL (
    echo Your email detected: %USER_EMAIL%
) else (
    echo No email detected from git config
    set /p USER_EMAIL="Please enter your primary email address: "
)

if defined USER_NAME (
    echo Your name detected: %USER_NAME%
) else (
    set /p USER_NAME="Please enter your name: "
)

echo.
echo ========================================
echo Your Information
echo ========================================
echo Name: %USER_NAME%
echo Email: %USER_EMAIL%
echo Windows User: %WINDOWS_USER%
echo ========================================
echo.

set /p CONFIRM="Is this information correct? (Y/N): "
if /i not "%CONFIRM%"=="Y" (
    echo.
    echo Please update your git config:
    echo   git config --global user.name "Your Name"
    echo   git config --global user.email "your.email@example.com"
    echo.
    echo Then run this wizard again.
    pause
    exit /b 1
)

echo.
echo [Step 2/3] Choose services to set up
echo.
echo Available services:
echo.
echo   1. GitHub Integration
echo      └─ Uses: GitHub account
echo      └─ Time: 2 minutes
echo      └─ Access: Your repositories, issues, PRs
echo.
echo   2. Google Drive
echo      └─ Uses: Gmail/Google account
echo      └─ Time: 5 minutes (OAuth setup)
echo      └─ Access: Your Google Drive files
echo.
echo   3. Brave Search
echo      └─ Uses: Brave API account
echo      └─ Time: 2 minutes
echo      └─ Access: Web search (2,000 free queries/month)
echo.
echo   4. OneDrive Cloud API
echo      └─ Uses: Microsoft account
echo      └─ Time: 5 minutes (OAuth setup)
echo      └─ Access: Your OneDrive cloud files
echo.
echo   5. Slack
echo      └─ Uses: Slack workspace account
echo      └─ Time: 3 minutes
echo      └─ Access: Your Slack workspace
echo.
echo   6. Everything Search (Windows)
echo      └─ Uses: Local installation
echo      └─ Time: 5 minutes
echo      └─ Access: Ultra-fast file search
echo.
echo   A. Set up ALL services (recommended for first-time)
echo   C. Custom selection
echo   Q. Quit
echo.

set /p CHOICE="Enter your choice: "

if /i "%CHOICE%"=="Q" exit /b 0

echo.
echo [Step 3/3] Setting up services...
echo.

REM Create user-info.json for auto-fill
echo Creating user profile...
(
echo {
echo   "userName": "%USER_NAME%",
echo   "userEmail": "%USER_EMAIL%",
echo   "windowsUser": "%WINDOWS_USER%",
echo   "setupDate": "%date% %time%",
echo   "detectedFrom": "git-config"
echo }
) > user-info.json

echo ✓ User profile created
echo.

REM Setup based on choice
if /i "%CHOICE%"=="1" goto setup_github
if /i "%CHOICE%"=="2" goto setup_google_drive
if /i "%CHOICE%"=="3" goto setup_brave
if /i "%CHOICE%"=="4" goto setup_onedrive_cloud
if /i "%CHOICE%"=="5" goto setup_slack
if /i "%CHOICE%"=="6" goto setup_everything
if /i "%CHOICE%"=="A" goto setup_all
if /i "%CHOICE%"=="C" goto setup_custom

echo Invalid choice
pause
exit /b 1

:setup_all
echo Setting up ALL services...
echo.
call :setup_github
call :setup_brave
call :setup_everything
echo.
echo ========================================
echo All Quick Setups Complete!
echo ========================================
echo.
echo Advanced setups require OAuth (more steps):
echo   - Google Drive: run setup-google-drive.bat
echo   - OneDrive Cloud: run setup-onedrive-cloud.bat
echo   - Slack: run setup-slack.bat
echo.
goto finish

:setup_custom
echo.
echo Select services (Y/N for each):
echo.
set /p DO_GITHUB="Set up GitHub? (Y/N): "
set /p DO_BRAVE="Set up Brave Search? (Y/N): "
set /p DO_EVERYTHING="Set up Everything? (Y/N): "
echo.
if /i "%DO_GITHUB%"=="Y" call :setup_github
if /i "%DO_BRAVE%"=="Y" call :setup_brave
if /i "%DO_EVERYTHING%"=="Y" call :setup_everything
goto finish

:setup_github
echo.
echo ----------------------------------------
echo Setting up GitHub
echo ----------------------------------------
if exist "setup-github-mcp.bat" (
    call setup-github-mcp.bat
) else (
    echo Error: setup-github-mcp.bat not found
)
goto :eof

:setup_brave
echo.
echo ----------------------------------------
echo Setting up Brave Search
echo ----------------------------------------
if exist "setup-brave-search.bat" (
    call setup-brave-search.bat
) else (
    echo Error: setup-brave-search.bat not found
)
goto :eof

:setup_everything
echo.
echo ----------------------------------------
echo Setting up Everything Search
echo ----------------------------------------
if exist "INSTALL-EVERYTHING.bat" (
    call INSTALL-EVERYTHING.bat
    if errorlevel 0 (
        if exist "enable-everything-mcp.bat" call enable-everything-mcp.bat
    )
) else (
    echo Error: INSTALL-EVERYTHING.bat not found
)
goto :eof

:finish
echo.
echo ========================================
echo Setup Wizard Complete!
echo ========================================
echo.
echo Your information saved to: user-info.json
echo MCP configuration: mcp-config.json
echo.
echo Next steps:
echo   1. Restart HJ Chat Desktop
echo   2. Try the test commands from NEXT-STEPS.md
echo.
echo For advanced setups (OAuth required):
echo   - Google Drive: run setup-google-drive.bat
echo   - OneDrive Cloud: run setup-onedrive-cloud.bat
echo   - Slack: run setup-slack.bat
echo.
echo Need help? See START-HERE.md
echo.
pause
exit /b 0
