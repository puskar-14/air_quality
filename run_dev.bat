@echo off
title UrbanAir AI Development Server
echo ==========================================================
echo    UrbanAir AI - Environmental Intelligence & Digital Twin
echo    Monitor. Predict. Investigate. Explain. Protect.
echo ==========================================================

echo Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "UrbanAir AI Backend" cmd /k ".\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload"

timeout /t 2 /nobreak >nul

echo Starting Vite React Frontend on http://localhost:5173 ...
cd frontend
npm run dev
