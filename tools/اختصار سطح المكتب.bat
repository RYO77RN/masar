@echo off
rem Creates the EnglishPath shortcut on the Desktop and in the Start menu.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-shortcut.ps1"
pause
