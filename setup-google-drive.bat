@echo off
REM Google Drive OAuth Setup - Semi-Automatic
REM Guides user through OAuth flow with their Gmail account

echo ========================================
echo Google Drive Setup - Easy OAuth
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
    echo.
    echo We'll help you connect this Gmail/Google account to HJ Chat.
) else (
    set /p USER_EMAIL="Enter your Gmail/Google account email: "
)

echo.
echo ========================================
echo OAuth Setup Steps
echo ========================================
echo.
echo This will open several web pages to guide you through:
echo.
echo 1. Create a Google Cloud Project
echo 2. Enable Google Drive API
echo 3. Create OAuth credentials
echo 4. Get your authorization code
echo 5. Exchange code for refresh token
echo.
echo Press any key to start...
pause >nul

echo.
echo [Step 1/5] Opening Google Cloud Console...
echo.
echo Instructions:
echo   1. Click "Select a project" at the top
echo   2. Click "NEW PROJECT"
echo   3. Enter project name: "HJ Chat Desktop"
echo   4. Click "CREATE"
echo   5. Wait for project to be created
echo.
start https://console.cloud.google.com/
echo.
echo Press any key when project is created...
pause >nul

echo.
echo [Step 2/5] Enabling Google Drive API...
echo.
echo Instructions:
echo   1. Make sure "HJ Chat Desktop" project is selected
echo   2. Click "ENABLE" button
echo   3. Wait for API to be enabled
echo.
start https://console.cloud.google.com/apis/library/drive.googleapis.com
echo.
echo Press any key when API is enabled...
pause >nul

echo.
echo [Step 3/5] Creating OAuth Credentials...
echo.
echo Instructions:
echo   1. Click "CREATE CREDENTIALS" at top
echo   2. Select "OAuth client ID"
echo   3. If prompted for consent screen:
echo      - Click "CONFIGURE CONSENT SCREEN"
echo      - Select "External" (for personal use)
echo      - Fill in:
echo        * App name: HJ Chat Desktop
echo        * User support email: %USER_EMAIL%
echo        * Developer email: %USER_EMAIL%
echo      - Click "SAVE AND CONTINUE"
echo      - Skip "Scopes" (click SAVE AND CONTINUE)
echo      - Add test user: %USER_EMAIL%
echo      - Click "SAVE AND CONTINUE"
echo   4. Back to credentials page
echo   5. Click "CREATE CREDENTIALS" → "OAuth client ID"
echo   6. Select application type: "Desktop app"
echo   7. Name: HJ Chat Desktop
echo   8. Click "CREATE"
echo.
start https://console.cloud.google.com/apis/credentials
echo.
echo Press any key when credentials are created...
pause >nul

echo.
echo [Step 4/5] Download OAuth Credentials
echo.
echo Instructions:
echo   1. Find your new OAuth 2.0 Client ID
echo   2. Click the download icon (down arrow)
echo   3. Save the JSON file
echo   4. Open the downloaded file in notepad
echo   5. Copy the "client_id" value
echo.
pause

set /p CLIENT_ID="Paste your Client ID here: "
echo.
echo Now copy the "client_secret" value from the same file
set /p CLIENT_SECRET="Paste your Client Secret here: "

echo.
echo [Step 5/5] Getting Authorization Code...
echo.
echo We'll now open a special URL where you'll sign in with:
echo   %USER_EMAIL%
echo.
echo Instructions:
echo   1. Sign in with your Google account (%USER_EMAIL%)
echo   2. Click "Continue" when warned (it's your own app)
echo   3. Check "See and download all your Google Drive files"
echo   4. Click "Continue"
echo   5. Copy the ENTIRE authorization code
echo.

REM Create authorization URL
set "REDIRECT_URI=http://localhost:8080"
set "SCOPE=https://www.googleapis.com/auth/drive"
set "AUTH_URL=https://accounts.google.com/o/oauth2/v2/auth?client_id=%CLIENT_ID%&redirect_uri=%REDIRECT_URI%&scope=%SCOPE%&response_type=code&access_type=offline&prompt=consent"

echo Opening authorization page...
start "%AUTH_URL%"
echo.
echo After authorizing, you'll be redirected to a page that can't load.
echo That's OK! Copy the 'code=' parameter from the URL bar.
echo.
echo Example URL:
echo   http://localhost:8080/?code=4/XXXXXXXXXXXXXXXX
echo                              ^^^^^^^^^^^^^^^^^^^^
echo Copy everything after 'code='
echo.
pause

set /p AUTH_CODE="Paste your authorization code here: "

echo.
echo [Final Step] Exchanging code for refresh token...
echo.

REM Create PowerShell script to exchange code for token
(
echo $body = @{
echo     code = '%AUTH_CODE%'
echo     client_id = '%CLIENT_ID%'
echo     client_secret = '%CLIENT_SECRET%'
echo     redirect_uri = 'http://localhost:8080'
echo     grant_type = 'authorization_code'
echo }
echo.
echo $response = Invoke-RestMethod -Uri 'https://oauth2.googleapis.com/token' -Method Post -Body $body
echo $response.refresh_token
) > get_token.ps1

for /f "tokens=*" %%i in ('powershell -ExecutionPolicy Bypass -File get_token.ps1 2^>nul') do set "REFRESH_TOKEN=%%i"
del get_token.ps1

if not defined REFRESH_TOKEN (
    echo.
    echo ERROR: Failed to get refresh token
    echo Please check your authorization code and try again
    pause
    exit /b 1
)

echo ✓ Refresh token obtained!
echo.
echo [Final Step] Updating Configuration...

REM Backup config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update config with PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.'google-drive'.enabled = $true; $json.servers.'google-drive'.autoStart = $true; $json.servers.'google-drive'.env.GOOGLE_CLIENT_ID = '%CLIENT_ID%'; $json.servers.'google-drive'.env.GOOGLE_CLIENT_SECRET = '%CLIENT_SECRET%'; $json.servers.'google-drive'.env.GOOGLE_REFRESH_TOKEN = '%REFRESH_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ Configuration updated!
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo Google Drive is now connected to:
    echo   %USER_EMAIL%
    echo.
    echo Next steps:
    echo   1. Restart HJ Chat Desktop
    echo   2. Try these commands:
    echo      "List files in my Google Drive"
    echo      "Search Google Drive for 'report'"
    echo      "Show recent files in Google Drive"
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
