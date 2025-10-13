@echo off
REM PostgreSQL Setup - Semi-Automatic
REM Supports local, remote, and Docker PostgreSQL

echo ========================================
echo PostgreSQL Database Setup
echo ========================================
echo.

cd /d "%~dp0"

echo This will help you connect to a PostgreSQL database.
echo.
echo You can connect to:
echo   1. Local PostgreSQL (installed on this computer)
echo   2. Remote PostgreSQL (server/cloud)
echo   3. Docker PostgreSQL (containerized)
echo   4. Quick setup with Docker (installs PostgreSQL automatically)
echo.

set /p SETUP_TYPE="Choose setup type (1-4): "

if "%SETUP_TYPE%"=="4" goto docker_quick_setup
if "%SETUP_TYPE%"=="3" goto docker_connect
if "%SETUP_TYPE%"=="2" goto remote_connect
if "%SETUP_TYPE%"=="1" goto local_connect

echo Invalid choice
pause
exit /b 1

:docker_quick_setup
echo.
echo ========================================
echo Quick Docker PostgreSQL Setup
echo ========================================
echo.
echo This will:
echo   1. Check if Docker is installed
echo   2. Pull PostgreSQL Docker image
echo   3. Create and start PostgreSQL container
echo   4. Configure HJ Chat to connect
echo.
echo Press any key to continue...
pause >nul

REM Check if Docker is installed
docker --version >nul 2>&1
if %errorLevel% neq 0 (
    echo.
    echo ERROR: Docker is not installed or not in PATH
    echo.
    echo Please install Docker Desktop:
    echo   https://www.docker.com/products/docker-desktop
    echo.
    echo After installing Docker, run this script again.
    pause
    exit /b 1
)

echo ✓ Docker is installed
echo.

REM Set default values for quick setup
set "DB_NAME=hjchat"
set "DB_USER=hjchat"
set "DB_PASS=hjchat123"
set "DB_PORT=5432"
set "CONTAINER_NAME=hjchat-postgres"

echo Creating PostgreSQL container...
echo   Container: %CONTAINER_NAME%
echo   Database: %DB_NAME%
echo   User: %DB_USER%
echo   Password: %DB_PASS%
echo   Port: %DB_PORT%
echo.

REM Check if container already exists
docker ps -a | findstr %CONTAINER_NAME% >nul 2>&1
if %errorLevel% equ 0 (
    echo WARNING: Container %CONTAINER_NAME% already exists
    set /p RECREATE="Remove and recreate? (Y/N): "
    if /i "%RECREATE%"=="Y" (
        echo Stopping and removing existing container...
        docker stop %CONTAINER_NAME% >nul 2>&1
        docker rm %CONTAINER_NAME% >nul 2>&1
    ) else (
        echo Using existing container
        docker start %CONTAINER_NAME% >nul 2>&1
        goto docker_configure
    )
)

echo Pulling PostgreSQL image...
docker pull postgres:16-alpine

echo.
echo Creating and starting container...
docker run -d ^
  --name %CONTAINER_NAME% ^
  -e POSTGRES_DB=%DB_NAME% ^
  -e POSTGRES_USER=%DB_USER% ^
  -e POSTGRES_PASSWORD=%DB_PASS% ^
  -p %DB_PORT%:5432 ^
  postgres:16-alpine

if %errorLevel% neq 0 (
    echo ERROR: Failed to create container
    pause
    exit /b 1
)

echo ✓ Container created and started
echo.
echo Waiting for PostgreSQL to be ready...
timeout /t 5 /nobreak >nul

:docker_configure
set "DB_HOST=localhost"
goto configure_mcp

:docker_connect
echo.
echo ========================================
echo Connect to Docker PostgreSQL
echo ========================================
echo.
echo Enter your Docker PostgreSQL details:
echo.

set /p CONTAINER_NAME="Container name (default: postgres): "
if not defined CONTAINER_NAME set "CONTAINER_NAME=postgres"

REM Check if container is running
docker ps | findstr %CONTAINER_NAME% >nul 2>&1
if %errorLevel% neq 0 (
    echo.
    echo WARNING: Container '%CONTAINER_NAME%' is not running
    echo.
    echo Available containers:
    docker ps -a
    echo.
    set /p START_IT="Try to start this container? (Y/N): "
    if /i "%START_IT%"=="Y" (
        docker start %CONTAINER_NAME%
        timeout /t 3 /nobreak >nul
    )
)

set "DB_HOST=localhost"
set /p DB_PORT="Port (default: 5432): "
if not defined DB_PORT set "DB_PORT=5432"

set /p DB_NAME="Database name: "
set /p DB_USER="Username: "
set /p DB_PASS="Password: "

goto configure_mcp

:remote_connect
echo.
echo ========================================
echo Connect to Remote PostgreSQL
echo ========================================
echo.
echo Enter your remote PostgreSQL server details:
echo.

set /p DB_HOST="Hostname or IP (e.g., db.example.com): "
set /p DB_PORT="Port (default: 5432): "
if not defined DB_PORT set "DB_PORT=5432"

set /p DB_NAME="Database name: "
set /p DB_USER="Username: "
set /p DB_PASS="Password: "

goto configure_mcp

:local_connect
echo.
echo ========================================
echo Connect to Local PostgreSQL
echo ========================================
echo.

REM Check if PostgreSQL is installed locally
where psql >nul 2>&1
if %errorLevel% equ 0 (
    echo ✓ PostgreSQL client found
) else (
    echo WARNING: PostgreSQL client (psql) not found in PATH
    echo.
    echo If PostgreSQL is installed, you may need to add it to PATH.
    echo Common locations:
    echo   C:\Program Files\PostgreSQL\16\bin
    echo   C:\Program Files\PostgreSQL\15\bin
    echo.
    echo Or install PostgreSQL from:
    echo   https://www.postgresql.org/download/windows/
    echo.
)

set "DB_HOST=localhost"
set /p DB_PORT="Port (default: 5432): "
if not defined DB_PORT set "DB_PORT=5432"

set /p DB_NAME="Database name: "
set /p DB_USER="Username (default: postgres): "
if not defined DB_USER set "DB_USER=postgres"

set /p DB_PASS="Password: "

:configure_mcp
echo.
echo ========================================
echo Testing Connection
echo ========================================
echo.

REM Create connection string
set "CONN_STRING=postgresql://%DB_USER%:%DB_PASS%@%DB_HOST%:%DB_PORT%/%DB_NAME%"

echo Testing connection to:
echo   Host: %DB_HOST%
echo   Port: %DB_PORT%
echo   Database: %DB_NAME%
echo   User: %DB_USER%
echo.

REM Test connection with psql if available
where psql >nul 2>&1
if %errorLevel% equ 0 (
    echo Testing with psql...
    set "PGPASSWORD=%DB_PASS%"
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -c "SELECT version();" >nul 2>&1
    if %errorLevel% equ 0 (
        echo ✓ Connection successful!
    ) else (
        echo ⚠ Connection test failed
        echo   This might still work with the MCP server
    )
    echo.
) else (
    echo Skipping connection test (psql not available)
    echo.
)

echo Updating Configuration...

REM Backup config
copy mcp-config.json mcp-config.json.backup >nul 2>&1

REM Update config with PowerShell
powershell -Command "& { $json = Get-Content mcp-config.json | ConvertFrom-Json; $json.servers.postgres.enabled = $true; $json.servers.postgres.autoStart = $true; $json.servers.postgres.args[1] = '%CONN_STRING%'; $json.servers.postgres.env.PGUSER = '%DB_USER%'; $prop = 'PGPASSWORD'; $json.servers.postgres.env.$prop = '%DB_PASS%'; $json.servers.postgres.env.PGHOST = '%DB_HOST%'; $json.servers.postgres.env.PGPORT = '%DB_PORT%'; $json.servers.postgres.env.PGDATABASE = '%DB_NAME%'; $json | ConvertTo-Json -Depth 10 | Set-Content mcp-config.json }"

if %errorLevel% equ 0 (
    echo ✓ Configuration updated!
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo PostgreSQL is now connected to:
    echo   Host: %DB_HOST%:%DB_PORT%
    echo   Database: %DB_NAME%
    echo   User: %DB_USER%
    echo.
    echo Connection string:
    echo   %CONN_STRING%
    echo.
    echo Next steps:
    echo   1. Restart HJ Chat Desktop
    echo   2. Try these commands:
    echo      "List tables in my database"
    echo      "Query SELECT * FROM users LIMIT 5"
    echo      "Show database schema"
    echo      "Execute: CREATE TABLE test (id SERIAL, name TEXT)"
    echo.
    echo SECURITY:
    echo   - Password is stored in mcp-config.json
    echo   - Never commit this file to Git!
    echo   - Use strong passwords for production
    echo.
    if "%SETUP_TYPE%"=="4" (
        echo DOCKER INFO:
        echo   - Container name: %CONTAINER_NAME%
        echo   - To stop: docker stop %CONTAINER_NAME%
        echo   - To start: docker start %CONTAINER_NAME%
        echo   - To remove: docker rm %CONTAINER_NAME%
        echo   - Data persists in Docker volume
        echo.
    )
) else (
    echo ERROR: Failed to update configuration
    pause
    exit /b 1
)

pause
