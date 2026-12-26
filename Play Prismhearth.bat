@echo off
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo.
  echo Prismhearth needs Node.js (v18+) installed to run.
  echo Download it free from: https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist "dist\server.mjs" (
  echo First-time setup: installing dependencies and building Prismhearth...
  call npm install && call npm run build
)

echo.
echo Launching Prismhearth...
node dist\server.mjs --open
pause
