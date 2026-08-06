@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0share_app.ps1"
if errorlevel 1 (
  echo.
  echo Sharing stopped or could not start. Review the message above.
  pause
)
