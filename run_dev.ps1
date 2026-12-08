# UrbanAir AI Development Startup Script (PowerShell)
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "    UrbanAir AI - Environmental Intelligence & Digital Twin" -ForegroundColor Cyan
Write-Host "    Monitor. Predict. Investigate. Explain. Protect." -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# Check Virtualenv Python
$pythonPath = ".\.venv\Scripts\python.exe"
if (-Not (Test-Path $pythonPath)) {
    Write-Host "Virtual environment python not found. Creating venv..." -ForegroundColor Red
    python -m venv .venv
    .\.venv\Scripts\pip install -r backend\requirements.txt
}

Write-Host "Starting FastAPI Backend on http://127.0.0.1:8000..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath $pythonPath -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload" -PassThru

Start-Sleep -Seconds 2

Write-Host "Starting Vite React Frontend on http://localhost:5173..." -ForegroundColor Green
Set-Location frontend
npm run dev
