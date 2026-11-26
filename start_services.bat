@echo off
echo ========================================================
echo   Starting AI Job Alert ^& Recommendation Agent
echo ========================================================

echo Starting FastAPI Backend on http://localhost:8000 ...
start "JobAgent - FastAPI Backend" cmd /k "cd backend && python -m uvicorn app.main:app --reload --port 8000"

timeout /t 3 /nobreak >nul

echo Starting Vite React Frontend on http://localhost:3000 ...
start "JobAgent - React Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ========================================================
echo  Both services launched!
echo  - Frontend: http://localhost:3000
echo  - Backend API Docs: http://localhost:8000/docs
echo ========================================================
pause
