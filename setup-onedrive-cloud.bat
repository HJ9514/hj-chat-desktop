@echo off
REM OneDrive Cloud OAuth Setup - Semi-Automatic
REM Guides user through OAuth flow with their Microsoft account

echo ========================================
echo OneDrive Cloud Setup - Easy OAuth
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
    echo We'll help you connect this Microsoft/OneDrive account to HJ Chat.
) else (
    set /p USER_EMAIL="Enter your Microsoft/OneDrive account email: "
)

echo.
echo ========================================
echo OneDrive vs OneDrive Local
echo ========================================
echo.
echo You have TWO OneDrive options:
echo.
echo ✓ OneDrive Local (Already enabled!)
echo   - Uses: Windows OneDrive sync folder
echo   - Path: C:\Users\%USERNAME%\OneDrive
echo   - Works: Offline
echo   - Speed: Fast (local files)
echo.
echo   OneDrive Cloud (This setup)
echo   - Uses: Microsoft cloud API
echo   - Access: Any OneDrive account
echo   - Works: Requires internet
echo   - Speed: Moderate (network requests)
echo   - Benefit: Access without Windows sync
echo.
echo Most users should use OneDrive Local (already working).
echo Only set up Cloud API if you need to access a different
echo OneDrive account or need cloud-only features.
echo.
set /p CONTINUE="Continue with Cloud API setup? (Y/N): "

if /i not "%CONTINUE%"=="Y" (
    echo Setup cancelled. Use OneDrive Local instead!
    pause
    exit /b 0
)

echo.
echo ========================================
echo OAuth Setup Steps
echo ========================================
echo.
echo This will open several web pages to guide you through:
echo.
echo 1. Register an Azure AD application
echo 2. Configure permissions for OneDrive
echo 3. Generate client secret
echo 4. Get your authorization code
echo 5. Exchange code for refresh token
echo.
echo Press any key to start...
pause >nul

echo.
echo [Step 1/5] Opening Azure Portal...
echo.
echo Instructions:
echo   1. Sign in with: %USER_EMAIL%
echo   2. Go to "App registrations"
echo   3. Click "+ New registration"
echo   4. Fill in:
echo      * Name: HJ Chat Desktop
echo      * Supported account types: Single tenant
echo      * Redirect URI: Web → http://localhost:8080
echo   5. Click "Register"
echo   6. Copy the "Application (client) ID"
echo.
start https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade
echo.
pause

set /p CLIENT_ID="Paste your Application (client) ID here: "

echo.
echo [Step 2/5] Creating Client Secret...
echo.
echo Instructions:
echo   1. In your app page, click "Certificates & secrets"
echo   2. Click "+ New client secret"
echo   3. Description: HJ Chat Desktop
echo   4. Expires: 24 months (or your preference)
echo   5. Click "Add"
echo   6. IMMEDIATELY copy the "Value" (not the ID!)
echo      (You won't be able to see it again!)
echo.
pause

set /p CLIENT_SECRET="Paste your Client Secret VALUE here: "

echo.
echo [Step 3/5] Adding API Permissions...
echo.
echo Instructions:
echo   1. In your app page, click "API permissions"
echo   2. Click "+ Add a permission"
echo   3. Select "Microsoft Graph"
echo   4. Select "Delegated permissions"
echo   5. Search for and check:
echo      - Files.Read.All
echo      - Files.ReadWrite.All
echo      - User.Read
echo   6. Click "Add permissions"
echo   7. Click "Grant admin consent for..." (if you're admin)
echo.
pause

echo.
echo [Step 4/5] Getting Authorization Code...
echo.
echo We'll now open a special URL where you'll sign in with:
echo   %USER_EMAIL%
echo.

REM Create authorization URL
set "REDIRECT_URI=http://localhost:8080"
set "SCOPE=Files.ReadWrite.All User.Read offline_access"
set "AUTH_URL=https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=%CLIENT_ID%&redirect_uri=%REDIRECT_URI%&scope=%SCOPE%&response_type=code&prompt=consent"

echo Opening authorization page...
start "%AUTH_URL%"
echo.
echo Instructions:
echo   1. Sign in with your Microsoft account (%USER_EMAIL%)
echo   2. Review permissions
echo   3. Click "Accept"
echo   4. You'll be redirected to a page that can't load
echo   5. That's OK! Copy the 'code=' parameter from URL bar
echo.
echo Example URL:
echo   http://localhost:8080/?code=M.XXXXXXXXXXXXXXXX
echo                              ^^^^^^^^^^^^^^^^^^^
echo Copy everything after 'code=' (before any &)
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
echo     scope = 'Files.ReadWrite.All User.Read offline_access'
echo }
echo.
echo $response = Invoke-RestMethod -Uri 'https://login.microsoftonline.com/common/oauth2/v2.0/token' -Method Post -Body $body
echo $response.refresh_token
) > get_token.ps1

for /f "tokens=*" %%i in ('powershell -ExecutionPolicy Bypass -File get_token.ps1 2^>nul') do set "REFRESH_TOKEN=%%i"
del get_token.ps1

if not defined REFRESH_TOKEN (
    echo.
    echo ERROR: Failed to get refresh token
    echo Please check your authorization code and try again
    echo.
    echo Common issues:
    echo   - Code expired (they expire quickly, get a new one)
    echo   - Extra characters copied (check for spaces or &)
    echo   - Client secret wrong (regenerate if needed)
    echo.
    pause
    exit /b 1
)

echo ✓ Refresh token obtained!
echo.
echo [Final Step] Updating Configuration...

REM Backup config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update config with PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.'onedrive-cloud'.enabled = $true; $json.servers.'onedrive-cloud'.autoStart = $true; $json.servers.'onedrive-cloud'.env.ONEDRIVE_CLIENT_ID = '%CLIENT_ID%'; $json.servers.'onedrive-cloud'.env.ONEDRIVE_CLIENT_SECRET = '%CLIENT_SECRET%'; $json.servers.'onedrive-cloud'.env.ONEDRIVE_REFRESH_TOKEN = '%REFRESH_TOKEN%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ Configuration updated!
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo OneDrive Cloud is now connected to:
    echo   %USER_EMAIL%
    echo.
    echo You now have BOTH OneDrive options:
    echo   ✓ OneDrive Local - For local synced files
    echo   ✓ OneDrive Cloud - For cloud API access
    echo.
    echo Next steps:
    echo   1. Restart HJ Chat Desktop
    echo   2. Try these commands:
    echo      "List cloud files in OneDrive"
    echo      "Show shared files in OneDrive"
    echo      "Search OneDrive cloud for 'report'"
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
