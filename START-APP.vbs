' HJ Chat Desktop - Silent Launcher
' Starts the app without showing command prompt window

Set objShell = CreateObject("WScript.Shell")
Set objFSO = CreateObject("Scripting.FileSystemObject")

' Get the directory where this script is located
strScriptDir = objFSO.GetParentFolderName(WScript.ScriptFullName)

' Change to app directory and run npm start silently
objShell.CurrentDirectory = strScriptDir
objShell.Run "cmd /c npm start", 0, False

' Wait a moment for app to initialize
WScript.Sleep 2000

' Show a notification
objShell.Popup "HJ Chat Desktop is starting..." & vbCrLf & "Window will appear in 5-15 seconds", 3, "HJ Chat Desktop", 64
