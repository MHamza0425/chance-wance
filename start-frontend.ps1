# Chance Wance - Start Frontend Server

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "Starting Frontend Server" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

if (-not (Test-Path "frontend")) {
    Write-Host "[ERROR] Frontend folder not found. Run GENERATE_PROJECT.ps1 first." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "frontend/node_modules")) {
    Write-Host "[ERROR] Dependencies not installed. Run install.ps1 first." -ForegroundColor Red
    exit 1
}

Push-Location frontend

Write-Host "[INFO] Starting React development server..." -ForegroundColor Cyan
Write-Host "[INFO] Port: 3000"                          -ForegroundColor Cyan
Write-Host "[INFO] API:  http://localhost:5000/api"     -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

npm start

Pop-Location