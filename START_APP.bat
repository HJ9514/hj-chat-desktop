@echo off
title HJ Chat - Launcher
color 0B

echo ========================================================
echo              HJ CHAT - APPLICATION LAUNCHER
echo ========================================================
echo.

cd /d "%~dp0"

:: Check if index.html exists
if not exist "index.html" (
    echo ERROR: index.html not found!
    pause
    exit /b 1
)

:: Try Python first (simplest and most reliable)
echo Checking for Python...
python --version >nul 2>&1
if %errorlevel% equ 0 (
    echo Python found! Starting web server...
    echo.
    echo Opening http://localhost:8080 in your browser...
    echo Press Ctrl+C to stop the server
    echo.
    timeout /t 2 /nobreak >nul
    start http://localhost:8080
    python -m http.server 8080
    pause
    exit /b 0
)

python3 --version >nul 2>&1
if %errorlevel% equ 0 (
    echo Python3 found! Starting web server...
    echo.
    echo Opening http://localhost:8080 in your browser...
    echo Press Ctrl+C to stop the server
    echo.
    timeout /t 2 /nobreak >nul
    start http://localhost:8080
    python3 -m http.server 8080
    pause
    exit /b 0
)

:: Try Node.js with npx
echo Python not found. Checking for Node.js...
where node >nul 2>&1
if %errorlevel% equ 0 (
    echo Node.js found!
    echo.
    
    :: Check if node_modules exists
    if not exist "node_modules" (
        echo Installing dependencies (first time only)...
        echo This takes 1-2 minutes...
        call npm install
    )
    
    echo Starting web server with Node.js...
    echo Opening http://localhost:8080 in your browser...
    echo Press Ctrl+C to stop the server
    echo.
    timeout /t 2 /nobreak >nul
    start http://localhost:8080
    npx http-server . -p 8080 -c-1 --cors
    pause
    exit /b 0
)

:: No server available - open file directly
echo.
echo Neither Python nor Node.js found.
echo Opening app in basic mode (limited features)...
echo.
echo For full features, install Python from: https://www.python.org/
echo.
timeout /t 2 /nobreak >nul
start "" "%~dp0index.html"
echo.
echo App opened in browser (file:// mode)
echo Some features may not work without a web server.
echo.
pause
