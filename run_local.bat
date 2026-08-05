@echo off
setlocal
cd /d "%~dp0"
set "PYTHON_EXE=..\.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" (
  echo Python environment not found at %PYTHON_EXE%
  echo Create the parent project environment before running Keychain Studio.
  exit /b 1
)
"%PYTHON_EXE%" -m uvicorn app.main:app --host 127.0.0.1 --port 8765
