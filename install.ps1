# Chance Wance - Installation Script

$ErrorActionPreference = 'Continue'

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "CHANCE WANCE - Installation" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

# ── Check Node.js ─────────────────────────────────────────────────────────────
Write-Host "[INFO] Checking Node.js..." -ForegroundColor Cyan
$node = Get-Command node -ErrorAction SilentlyContinue
if ($null -eq $node) {
    Write-Host "[ERROR] Node.js not found. Download from https://nodejs.org/" -ForegroundColor Red
    exit 1
}
Write-Host "[SUCCESS] Node.js found" -ForegroundColor Green

# ── Check project folders exist ───────────────────────────────────────────────
if (-not (Test-Path "backend")) {
    Write-Host "[ERROR] backend/ folder not found. Run GENERATE_PROJECT.ps1 first." -ForegroundColor Red
    exit 1
}
if (-not (Test-Path "frontend")) {
    Write-Host "[ERROR] frontend/ folder not found. Run GENERATE_PROJECT.ps1 first." -ForegroundColor Red
    exit 1
}

# ── Install backend dependencies ──────────────────────────────────────────────
Write-Host "[INFO] Installing backend dependencies..." -ForegroundColor Cyan
Push-Location backend
Write-Host "Running: npm install"
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Backend npm install failed" -ForegroundColor Red
    Pop-Location
    exit 1
}
Write-Host "[SUCCESS] Backend dependencies installed" -ForegroundColor Green
Pop-Location

# ── Set up database ───────────────────────────────────────────────────────────
Write-Host "[INFO] Setting up database..." -ForegroundColor Cyan
Push-Location backend
node database/setup.js
if ($LASTEXITCODE -ne 0) {
    Write-Host "[WARN] Database setup returned an error - check output above" -ForegroundColor Yellow
} else {
    Write-Host "[SUCCESS] Database initialized" -ForegroundColor Green
}
Pop-Location

# ── Install frontend dependencies ─────────────────────────────────────────────
Write-Host "[INFO] Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
Write-Host "Running: npm install"
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Frontend npm install failed" -ForegroundColor Red
    Pop-Location
    exit 1
}
Write-Host "[SUCCESS] Frontend dependencies installed" -ForegroundColor Green
Pop-Location

# ── Done ──────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "SETUP COMPLETE!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  Terminal 1: .\start-backend.ps1"  -ForegroundColor White
Write-Host "  Terminal 2: .\start-frontend.ps1" -ForegroundColor White
Write-Host ""