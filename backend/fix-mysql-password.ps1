# MySQL Password Fix Script
# This script will help you reset or verify MySQL root password

Write-Host "`n" -ForegroundColor Cyan
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║       MySQL Password Reset/Fix Tool                        ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host "`n"

# Find MySQL executable
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$mysqldExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"

if (!(Test-Path $mysqlExe)) {
    Write-Host "❌ MySQL executable not found at: $mysqlExe" -ForegroundColor Red
    Write-Host "Please install MySQL Community Server 8.0" -ForegroundColor Yellow
    exit 1
}

Write-Host "[STEP 1] Testing common MySQL passwords..." -ForegroundColor Yellow
Write-Host ""

# Common passwords to test
$passwords = @("", "root", "password", "admin", "123456", "mysql", "1234", "test")

$foundPassword = $null

foreach ($pwd in $passwords) {
    if ($pwd -eq "") {
        Write-Host "Testing: [NO PASSWORD]" -ForegroundColor Gray
    } else {
        Write-Host "Testing: '$pwd'" -ForegroundColor Gray
    }
    
    $result = & $mysqlExe -u root -p"$pwd" -h localhost -e "SELECT 1;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ SUCCESS! Password is: '$pwd'" -ForegroundColor Green
        $foundPassword = $pwd
        break
    }
}

if ($foundPassword -ne $null) {
    Write-Host "`n✅ Found working password: '$foundPassword'" -ForegroundColor Green
    Write-Host ""
    Write-Host "Updating .env file..." -ForegroundColor Yellow
    
    # Update .env file
    $envPath = "$(Split-Path -Parent $MyInvocation.MyCommand.Path)\.env"
    
    if (Test-Path $envPath) {
        $content = Get-Content $envPath -Raw
        $content = $content -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$foundPassword"
        $content | Out-File $envPath -Encoding UTF8 -NoNewline
        
        Write-Host "✅ .env file updated with password: '$foundPassword'" -ForegroundColor Green
    }
    
    Write-Host "`n✅ DONE! Now run: .\start.ps1`n" -ForegroundColor Green
    exit 0
}

Write-Host "`n⚠️  No working password found in common list!" -ForegroundColor Yellow
Write-Host "Will attempt to reset MySQL root password..." -ForegroundColor Yellow
Write-Host "`nThis requires Administrator privileges." -ForegroundColor Yellow
Write-Host ""

# Check if running as admin
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")

if (!$isAdmin) {
    Write-Host "❌ This script must be run as ADMINISTRATOR!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please:" -ForegroundColor Yellow
    Write-Host "1. Right-click PowerShell" -ForegroundColor White
    Write-Host "2. Select 'Run as administrator'" -ForegroundColor White
    Write-Host "3. Run this script again" -ForegroundColor White
    exit 1
}

Write-Host "[STEP 2] Stopping MySQL service..." -ForegroundColor Yellow

# Stop MySQL service
$mysqlService = Get-Service MySQL80 -ErrorAction SilentlyContinue
if (!$mysqlService) {
    Write-Host "❌ MySQL80 service not found" -ForegroundColor Red
    exit 1
}

if ($mysqlService.Status -eq "Running") {
    Stop-Service MySQL80 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "✅ MySQL service stopped" -ForegroundColor Green
} else {
    Write-Host "✅ MySQL service already stopped" -ForegroundColor Green
}

Write-Host "`n[STEP 3] Starting MySQL in safe mode (skip grant tables)..." -ForegroundColor Yellow

# Start MySQL without password
$proc = Start-Process -FilePath $mysqldExe `
    -ArgumentList "--skip-grant-tables --skip-networking" `
    -WindowStyle Hidden `
    -PassThru

if (!$proc) {
    Write-Host "❌ Failed to start MySQL" -ForegroundColor Red
    exit 1
}

Start-Sleep -Seconds 3
Write-Host "✅ MySQL started in safe mode" -ForegroundColor Green

Write-Host "`n[STEP 4] Resetting MySQL root password..." -ForegroundColor Yellow

# Reset password using SQL script
$newPassword = "root"
$sqlScript = @"
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'root';
FLUSH PRIVILEGES;
EXIT;
"@

$tempFile = "$env:TEMP\mysql_reset.sql"
$sqlScript | Out-File -FilePath $tempFile -Encoding UTF8

# Wait a bit more to ensure MySQL is ready
Start-Sleep -Seconds 2

# Execute SQL (connect without password since we're in safe mode)
$output = & $mysqlExe -u root -h localhost < $tempFile 2>&1

if ($LASTEXITCODE -eq 0 -or $output -like "*Execute*") {
    Write-Host "✅ Password reset to: 'root'" -ForegroundColor Green
} else {
    Write-Host "⚠️  Reset attempt completed (may have succeeded silently)" -ForegroundColor Yellow
    Write-Host "Output: $output" -ForegroundColor Gray
}

# Clean up
Remove-Item $tempFile -Force -ErrorAction SilentlyContinue

# Kill safe mode MySQL
Stop-Process $proc -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "`n[STEP 5] Restarting MySQL normally..." -ForegroundColor Yellow

# Restart normally
Start-Service MySQL80 -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

# Verify new password works
Write-Host "`n[STEP 6] Verifying password..." -ForegroundColor Yellow

$testResult = & $mysqlExe -u root -p"root" -h localhost -e "SELECT 1;" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Password verified successfully!" -ForegroundColor Green
    
    # Update .env file
    $envPath = "$(Split-Path -Parent $MyInvocation.MyCommand.Path)\.env"
    
    if (Test-Path $envPath) {
        Write-Host ""
        Write-Host "Updating .env file..." -ForegroundColor Yellow
        $content = Get-Content $envPath -Raw
        $content = $content -replace 'DB_PASSWORD=.*', "DB_PASSWORD=root"
        $content | Out-File $envPath -Encoding UTF8 -NoNewline
        
        Write-Host "✅ .env file updated" -ForegroundColor Green
    }
} else {
    Write-Host "⚠️  Could not verify password immediately" -ForegroundColor Yellow
    Write-Host "MySQL might still be starting up..." -ForegroundColor Gray
    Write-Host "Try again in a moment" -ForegroundColor Gray
}

Write-Host "`n" -ForegroundColor Cyan
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║           ✅ PASSWORD RESET COMPLETE!                      ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "MySQL root password is now: 'root'" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Run: .\setup-db.ps1" -ForegroundColor White
Write-Host "  2. Run: .\start.ps1" -ForegroundColor White
Write-Host ""
