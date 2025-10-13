@echo off
echo ========================================
echo  HJ Chat Desktop - Manual Testing Mode
echo ========================================
echo.

:: Create test logs directory
if not exist "test-logs" mkdir test-logs

:: Get timestamp
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "timestamp=%dt:~0,8%-%dt:~8,6%"

:: Set test environment variables
set TEST_MODE=true
set LOG_LEVEL=debug
set NODE_ENV=development

echo [INFO] Starting application in TEST MODE
echo [INFO] Test session: %timestamp%
echo [INFO] Logs will be saved to: test-logs\session-%timestamp%.log
echo.
echo Press Ctrl+C to stop testing and save results
echo.

:: Start the application with logging
npm start 2>&1 | tee test-logs\session-%timestamp%.log

echo.
echo ========================================
echo  Testing Session Ended
echo ========================================
echo Test logs saved to: test-logs\session-%timestamp%.log
echo.
echo Next steps:
echo 1. Fill out MANUAL-TEST-RESULTS.csv with your findings
echo 2. Report any bugs in BUG-REPORT-TEMPLATE.md
echo 3. Review TEST-SESSION-LOG.md for details
echo.
pause
