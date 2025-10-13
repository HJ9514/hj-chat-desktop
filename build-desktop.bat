@echo off
echo ========================================
echo HJ Chat Desktop - Building...
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo Please download and install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js found:
node --version
echo.

REM Check if dependencies are installed
if not exist "node_modules" (
    echo [SETUP] Installing dependencies...
    echo This may take a few minutes...
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [ERROR] Failed to install dependencies!
        pause
        exit /b 1
    )
    echo.
)

REM Build the application
echo [BUILD] Building Windows executable...
echo This will create:
echo   - Installer (HJ Chat-2.0.0-x64.exe)
echo   - Portable (HJ Chat-2.0.0-Portable.exe)
echo.
echo Please wait, this may take 5-10 minutes...
echo.

call npm run build

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Build failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo [SUCCESS] Build complete!
echo ========================================
echo.
echo Output files in: dist\
echo   - HJ Chat-2.0.0-x64.exe (Installer)
echo   - HJ Chat-2.0.0-Portable.exe (Portable)
echo.
echo You can now distribute these files!
echo.

REM Open dist folder
start "" "dist"

pause
