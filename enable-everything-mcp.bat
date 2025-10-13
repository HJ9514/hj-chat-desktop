@echo off
REM Enable Everything MCP Server
REM Modifies mcp-config.json to enable Everything search

echo ========================================
echo Enable Everything MCP Server
echo ========================================
echo.

REM Check if Everything is installed
if not exist "C:\Program Files\Everything\Everything.exe" (
    echo ERROR: Everything is not installed
    echo Please run INSTALL-EVERYTHING.bat first
    echo.
    pause
    exit /b 1
)

echo Everything is installed. Enabling MCP server...
echo.

REM Backup current config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Enable Everything in config using PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.everything.enabled = $true; $json.servers.everything.autoStart = $true; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo.
    echo ========================================
    echo Everything MCP Enabled!
    echo ========================================
    echo.
    echo Everything search is now enabled in HJ Chat.
    echo.
    echo Next steps:
    echo 1. Restart HJ Chat Desktop
    echo 2. Try: "Find all PDF files"
    echo 3. Try: "Search for files modified today"
    echo.
    echo Ultra-fast file search is ready!
    echo.
) else (
    echo ERROR: Failed to enable Everything MCP
    echo Please edit mcp-config.json manually
    echo.
    REM Restore backup
    if exist mcp-config.json.backup (
        copy mcp-config.json.backup mcp-config.json >nul 2>&1
    )
)

pause
