# Chance Wance - Start Backend Server

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "Starting Backend Server" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

if (-not (Test-Path "backend")) {
    Write-Host "[ERROR] Backend folder not found. Run GENERATE_PROJECT.ps1 first." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "backend/node_modules")) {
    Write-Host "[ERROR] Dependencies not installed. Run install.ps1 first." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "backend/.env")) {
    Write-Host "[WARN] .env file not found. Using defaults." -ForegroundColor Yellow
}

Push-Location backend

Write-Host "[INFO] Starting server..."   -ForegroundColor Cyan
Write-Host "[INFO] Port: 5000"           -ForegroundColor Cyan
Write-Host "[INFO] Environment: development" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

npm start

Pop-Location