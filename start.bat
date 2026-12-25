@echo off
rem EnglishPath one-click start: runs tools\launch.ps1 (starts the server hidden and opens the app).
rem Tip: the Desktop shortcut does the same without this short black window.
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\launch.ps1"
if not errorlevel 1 exit /b 0

rem The launcher could not run (for example PowerShell scripts are blocked): run the server here instead.
where node >nul 2>nul
if %errorlevel%==0 (
  node tools\server.js
) else (
  echo.
  echo  EnglishPath could not start. Install Node.js from https://nodejs.org and try again.
  echo.
)
pause
