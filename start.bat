@echo off
REM Double-click to start Practice Before It's Real (Windows). Opens two windows: backend and frontend.
cd /d "%~dp0"
if not exist backend\.venv\Scripts\python.exe (
  echo Backend not set up yet. See README "Run it locally".
  pause
  exit /b 1
)
if not exist frontend\node_modules (
  echo Frontend not set up yet. Run "npm install" in the frontend folder first.
  pause
  exit /b 1
)
start "Practice Before It's Real backend" cmd /k "cd backend && .venv\Scripts\python -m uvicorn main:app --reload --port 8000"
start "Practice Before It's Real frontend" cmd /k "cd frontend && npm run dev"
timeout /t 8 /nobreak >nul
start http://localhost:3000
