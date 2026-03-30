# Simple Alumni Backend Startup Script

Write-Host "`n===============================================" -ForegroundColor Cyan
Write-Host "  Alumni Backend - Starting" -ForegroundColor Cyan
Write-Host "===============================================`n" -ForegroundColor Cyan

# Get backend directory
$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Backend directory: $backendDir" -ForegroundColor Gray

# Check if node_modules exists
if (!(Test-Path "$backendDir\node_modules")) {
    Write-Host "`n[1] Installing dependencies..." -ForegroundColor Yellow
    Push-Location $backendDir
    npm install
    Pop-Location
    Write-Host "✅ Dependencies installed`n" -ForegroundColor Green
}

# Check .env file
if (!(Test-Path "$backendDir\.env")) {
    Write-Host "❌ ERROR: .env file not found!" -ForegroundColor Red
    Write-Host "Create .env file with the following content:" -ForegroundColor Yellow
    Write-Host @"
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=alumni_db
JWT_SECRET=your_super_secret_jwt_key_change_in_production
"@ -ForegroundColor White
    exit 1
}

# Start backend
Write-Host "[2] Starting backend server..." -ForegroundColor Yellow
Write-Host "    Listening on http://localhost:3000" -ForegroundColor Green
Write-Host "    Press Ctrl+C to stop`n" -ForegroundColor Gray

Push-Location $backendDir
node app.js
Pop-Location
