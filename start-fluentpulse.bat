@echo off
title FluentPulse AI - Spoken English Practice Assistant
cd /d "%~dp0"

echo ==================================================
echo   FluentPulse AI - Spoken English Assistant
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Please install Node.js v20+ from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/4] Installing root dependencies...
  call npm.cmd install
)

if not exist "server\node_modules" (
  echo [2/4] Installing server dependencies...
  call npm.cmd install --prefix server
)

if not exist "client\node_modules" (
  echo [3/4] Installing client dependencies...
  call npm.cmd install --prefix client
)

if not exist "server\.env" (
  if exist "server\.env.example" (
    echo [4/4] Creating server\.env from server\.env.example...
    copy "server\.env.example" "server\.env" >nul
    echo       TIP: Add your GROQ_API_KEY and FISH_AUDIO_API_KEY in server\.env for live AI!
  )
)

echo.
echo Starting FluentPulse AI...
echo Opening http://localhost:5173 in your browser shortly...
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:5173"

call npm.cmd run dev
pause
