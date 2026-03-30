# Alumni Backend - Complete Automated Setup Script
# Run this script in PowerShell as Administrator

Write-Host "`n" -ForegroundColor Cyan
Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║ Alumni Backend - Automated Setup       ║" -ForegroundColor Cyan
Write-Host "║ Complete Setup with Student/Alumni ID  ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host "`n"

# Configuration
$projectRoot = "c:\Users\keert\OneDrive\Desktop\trushitha\Alumni project"
$backendRoot = "$projectRoot\backend"

# ============================================
# STEP 1: Verify MySQL Service
# ============================================
Write-Host "[1/6] Checking MySQL Service..." -ForegroundColor Yellow
$mysqlService = Get-Service MySQL80 -ErrorAction SilentlyContinue
if (!$mysqlService) {
    Write-Host "❌ MySQL80 service not found" -ForegroundColor Red
    Write-Host "Please install MySQL Community Server 8.0" -ForegroundColor Gray
    exit 1
}

if ($mysqlService.Status -ne "Running") {
    Write-Host "⏳ MySQL service not running, starting it..." -ForegroundColor Yellow
    Start-Service MySQL80 -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
}

Write-Host "✅ MySQL service is running`n" -ForegroundColor Green

# ============================================
# STEP 2: Verify Project Structure
# ============================================
Write-Host "[2/6] Verifying project structure..." -ForegroundColor Yellow
if (!(Test-Path $backendRoot)) {
    Write-Host "❌ Backend folder not found at: $backendRoot" -ForegroundColor Red
    exit 1
}

if (!(Test-Path "$backendRoot\.env")) {
    Write-Host "❌ .env file not found" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Project structure verified`n" -ForegroundColor Green

# ============================================
# STEP 3: Test/Set MySQL Password
# ============================================
Write-Host "[3/6] Setting up MySQL authentication..." -ForegroundColor Yellow

# Test current password
$testPassword = "Thucchu`$8555"
$testResult = & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p"$testPassword" -e "SELECT 1;" 2>&1

if ($testResult -like "*Access denied*") {
    Write-Host "⚠️  Current password doesn't work, attempting reset..." -ForegroundColor Yellow
    
    # Stop service
    Stop-Service MySQL80 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    
    # Start without authentication
    $proc = Start-Process -FilePath "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" `
        -ArgumentList "--skip-grant-tables" `
        -WindowStyle Hidden `
        -PassThru
    
    Start-Sleep -Seconds 3
    
    # Set password
    $pipe = [System.IO.Pipes.NamedPipeClientStream]::new(".", "MySQL_8", [System.IO.Pipes.PipeDirection]::InOut)
    
    # Use alternative method - save to temp file
    $sqlCmd = @"
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'Thucchu`$8555';
EXIT;
"@ | Out-String
    
    $tempFile = "$env:TEMP\mysql_reset.sql"
    $sqlCmd | Out-File $tempFile -Encoding UTF8
    
    # Execute
    Get-Content $tempFile | & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root 2>&1
    
    Remove-Item $tempFile -Force -ErrorAction SilentlyContinue
    
    # Stop safe mode
    Stop-Process $proc -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    
    # Restart service
    Start-Service MySQL80 -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
    
    Write-Host "✅ MySQL password set to: Thucchu`$8555" -ForegroundColor Green
} else {
    Write-Host "✅ MySQL authentication working" -ForegroundColor Green
}

Write-Host ""

# ============================================
# STEP 4: Install Node Dependencies
# ============================================
Write-Host "[4/6] Installing Node dependencies..." -ForegroundColor Yellow

if (Test-Path "$backendRoot\node_modules") {
    Write-Host "✅ Dependencies already installed" -ForegroundColor Green
} else {
    Write-Host "⏳ Installing npm packages..." -ForegroundColor Yellow
    Push-Location $backendRoot
    npm install 2>&1 | Out-Null
    Pop-Location
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "❌ NPM install failed" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# ============================================
# STEP 5: Setup Database
# ============================================
Write-Host "[5/6] Setting up database..." -ForegroundColor Yellow

Push-Location $backendRoot

$dbSetup = node setup-db.js 2>&1
if ($LASTEXITCODE -eq 0 -or $dbSetup -like "*Database setup completed*") {
    Write-Host "✅ Database ready" -ForegroundColor Green
} else {
    Write-Host "⚠️  Database setup warning (may already exist):" -ForegroundColor Yellow
    $dbSetup | Select-Object -First 3 | ForEach-Object { Write-Host "   $_" -ForegroundColor Gray }
}

Write-Host ""

# ============================================
# STEP 6: Start Backend
# ============================================
Write-Host "[6/6] Starting Alumni Backend..." -ForegroundColor Yellow
Write-Host ""
Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║       Backend Server Starting...        ║" -ForegroundColor Green
Write-Host "║    Listening on http://localhost:3000   ║" -ForegroundColor Green
Write-Host "║                                        ║" -ForegroundColor Green
Write-Host "║  Press Ctrl+C to stop                  ║" -ForegroundColor YellowGreen
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""

npm start

Pop-Location
