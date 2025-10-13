@echo off
title HJ Chat - Complete Windows Setup
color 0A

echo ========================================================
echo    HJ CHAT UI - COMPLETE WINDOWS SETUP
echo ========================================================
echo.
echo This script will set up everything needed to run HJ Chat
echo with full MCP integration on Windows.
echo.
pause

REM Check Administrator privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo WARNING: Not running as Administrator
    echo Some features may not install correctly
    echo.
)

REM Check Node.js installation
echo.
echo [1/7] Checking Node.js installation...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo.
    echo Please download and install Node.js from:
    echo https://nodejs.org/
    echo.
    echo After installing, run this script again.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do echo Node.js version: %%i
)

REM Check npm installation
echo.
echo [2/7] Checking npm installation...
where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: npm is not found!
    echo Please reinstall Node.js
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('npm --version') do echo npm version: %%i
)

REM Install dependencies
echo.
echo [3/7] Installing project dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

REM Install MCP servers if not already installed
echo.
echo [4/7] Installing MCP servers...
if not exist node_modules\@modelcontextprotocol\server-filesystem (
    echo Installing filesystem server...
    call npm install @modelcontextprotocol/server-filesystem
)
if not exist node_modules\@modelcontextprotocol\server-memory (
    echo Installing memory server...
    call npm install @modelcontextprotocol/server-memory
)
echo MCP servers installed successfully!

REM Check Python (optional for some MCP servers)
echo.
echo [5/7] Checking Python installation (optional)...
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo Python not found (optional - some MCP servers may require it)
) else (
    for /f "tokens=*" %%i in ('python --version') do echo Python version: %%i
)

REM Create startup script
echo.
echo [6/7] Creating startup script...
(
echo @echo off
echo title HJ Chat Application
echo color 0A
echo.
echo echo Starting HJ Chat Application...
echo echo.
echo.
echo REM Start Ollama if installed
echo where ollama ^>nul 2^>^&1
echo if %%errorlevel%% equ 0 ^(
echo     echo Starting Ollama AI service...
echo     start /B ollama serve
echo     timeout /t 2 /nobreak ^>nul
echo ^) else ^(
echo     echo Ollama not installed - using remote API
echo ^)
echo.
echo REM Generate secure token
echo echo Generating secure authentication token...
echo set MCP_AUTH_TOKEN=secure_%%RANDOM%%%%RANDOM%%%%RANDOM%%
echo.
echo REM Start MCP Bridge Server
echo echo Starting MCP Bridge Server...
echo start /B node mcp-bridge-server.js
echo timeout /t 2 /nobreak ^>nul
echo.
echo REM Start web server
echo echo Starting web server...
echo start /B npx http-server . -p 8080 -c-1 --cors
echo timeout /t 3 /nobreak ^>nul
echo.
echo REM Open browser
echo echo Opening application in browser...
echo start http://localhost:8080
echo.
echo echo.
echo echo ========================================
echo echo    HJ Chat is now running!
echo echo ========================================
echo echo.
echo echo Access the application at:
echo echo http://localhost:8080
echo echo.
echo echo Press Ctrl+C to stop all services
echo echo.
echo pause ^>nul
) > START_HJ_CHAT.bat

echo Startup script created: START_HJ_CHAT.bat

REM Create MCP config
echo.
echo [7/7] Creating MCP configuration...
call :CreateMCPConfig

echo.
echo ========================================================
echo    SETUP COMPLETE!
echo ========================================================
echo.
echo To start the application, run:
echo    START_HJ_CHAT.bat
echo.
echo Or manually start services:
echo    1. Run: start-mcp-windows.bat
echo    2. Open: http://localhost:8080
echo.
pause
exit /b 0

:CreateMCPConfig
(
echo {
echo   "servers": {
echo     "filesystem": {
echo       "command": "node",
echo       "args": ["node_modules/@modelcontextprotocol/server-filesystem/dist/index.js"],
echo       "env": {
echo         "ALLOWED_PATHS": "%USERPROFILE%\\Documents,%USERPROFILE%\\Desktop,%CD%"
echo       }
echo     },
echo     "memory": {
echo       "command": "node",
echo       "args": ["node_modules/@modelcontextprotocol/server-memory/dist/index.js"]
echo     }
echo   },
echo   "security": {
echo     "requireAuth": true,
echo     "allowedOrigins": ["http://localhost:8080", "http://localhost:3000"],
echo     "rateLimit": {
echo       "requests": 100,
echo       "window": 60000
echo     }
echo   }
echo }
) > mcp-config.json
echo MCP configuration created: mcp-config.json
exit /b 0