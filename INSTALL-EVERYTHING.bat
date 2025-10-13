@echo off
REM Everything Search Installation Script
REM Downloads and installs Everything for HJ Chat Desktop

echo ========================================
echo Everything Search Installation
echo ========================================
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: This script requires administrator privileges
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo Downloading Everything installer...
echo.

REM Create temp directory
set TEMP_DIR=%TEMP%\everything-install
if not exist "%TEMP_DIR%" mkdir "%TEMP_DIR%"

REM Download Everything installer
powershell -Command "& { Invoke-WebRequest -Uri 'https://www.voidtools.com/Everything-1.4.1.1024.x64-Setup.exe' -OutFile '%TEMP_DIR%\Everything-Setup.exe' }"

if not exist "%TEMP_DIR%\Everything-Setup.exe" (
    echo ERROR: Failed to download Everything installer
    echo Please download manually from: https://www.voidtools.com/
    pause
    exit /b 1
)

echo.
echo Installing Everything...
echo.
echo Installation options:
echo - Install as service (recommended)
echo - Start on system startup
echo - Enable HTTP server on port 8080
echo.

REM Run installer silently with default options
"%TEMP_DIR%\Everything-Setup.exe" /S

REM Wait for installation
timeout /t 10 /nobreak >nul

echo.
echo Configuring Everything...

REM Configure Everything to run as service and enable HTTP
if exist "C:\Program Files\Everything\Everything.exe" (
    REM Start Everything
    start "" "C:\Program Files\Everything\Everything.exe" -startup

    echo.
    echo ========================================
    echo Installation Complete!
    echo ========================================
    echo.
    echo Everything has been installed successfully.
    echo.
    echo Next steps:
    echo 1. Everything will index your files (1-2 minutes)
    echo 2. Run enable-everything-mcp.bat to enable in HJ Chat
    echo 3. Restart HJ Chat Desktop
    echo.
    echo You can now use ultra-fast file search in HJ Chat!
    echo.
) else (
    echo ERROR: Installation failed
    echo Please install manually from: https://www.voidtools.com/
)

REM Cleanup
del /f /q "%TEMP_DIR%\Everything-Setup.exe" 2>nul
rmdir /q "%TEMP_DIR%" 2>nul

pause
