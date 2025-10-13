@echo off
REM Create Desktop Shortcut for HJ Chat Desktop

echo ========================================
echo Creating Desktop Shortcut
echo ========================================
echo.

set SCRIPT_DIR=%~dp0
set SHORTCUT_NAME=HJ Chat Desktop.lnk
set DESKTOP=%USERPROFILE%\Desktop

echo Creating shortcut on Desktop...

REM Create VBS script to create shortcut
echo Set oWS = WScript.CreateObject("WScript.Shell") > CreateShortcut.vbs
echo sLinkFile = "%DESKTOP%\%SHORTCUT_NAME%" >> CreateShortcut.vbs
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> CreateShortcut.vbs
echo oLink.TargetPath = "%SCRIPT_DIR%RUN-APP.bat" >> CreateShortcut.vbs
echo oLink.WorkingDirectory = "%SCRIPT_DIR%" >> CreateShortcut.vbs
echo oLink.Description = "HJ Chat Desktop with MCP Integration" >> CreateShortcut.vbs
echo oLink.IconLocation = "%SCRIPT_DIR%icon.png" >> CreateShortcut.vbs
echo oLink.Save >> CreateShortcut.vbs

REM Execute VBS script
cscript //nologo CreateShortcut.vbs

REM Clean up
del CreateShortcut.vbs

echo.
echo ========================================
echo SUCCESS!
echo ========================================
echo.
echo Desktop shortcut created: %SHORTCUT_NAME%
echo.
echo You can now double-click the shortcut on your Desktop
echo to launch HJ Chat Desktop!
echo.
pause
