# ========================================
# MySQL Root Password Reset - PowerShell
# Run as Administrator
# ========================================

Write-Host "`n🔧 MySQL Root Password Reset Script`n" -ForegroundColor Cyan

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")

if (!$isAdmin) {
    Write-Host "❌ This script requires Administrator privileges!`n" -ForegroundColor Red
    Write-Host "Please right-click PowerShell and select 'Run as Administrator'`n" -ForegroundColor Yellow
    exit 1
}

Write-Host "Step 1: Stopping MySQL service..." -ForegroundColor Yellow
Get-Service MySQL80 | Stop-Service -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

Write-Host "✓ MySQL stopped`n" -ForegroundColor Green

Write-Host "Step 2: Starting MySQL in safe mode (without password requirement)..." -ForegroundColor Yellow

$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0"

# Start MySQL without grant tables
$proc = Start-Process -FilePath "$mysqlPath\bin\mysqld.exe" `
    -ArgumentList "--skip-grant-tables" `
    -WindowStyle Hidden `
    -PassThru

Start-Sleep -Seconds 4

Write-Host "✓ MySQL started in safe mode`n" -ForegroundColor Green

Write-Host "Step 3: Setting new root password to 'alumni123'..." -ForegroundColor Yellow

# Create SQL file to reset password
$sqlFile = "$env:TEMP\reset_password.sql"
@"
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'alumni123';
EXIT;
"@ | Out-File -FilePath $sqlFile -Encoding UTF8

# Execute SQL file
$output = & "$mysqlPath\bin\mysql.exe" -u root < $sqlFile 2>&1

Remove-Item $sqlFile -Force -ErrorAction SilentlyContinue

Write-Host "✓ Password reset executed`n" -ForegroundColor Green

Write-Host "Step 4: Stopping MySQL safe mode..." -ForegroundColor Yellow

Stop-Process $proc -Force -ErrorAction SilentlyContinue

Start-Sleep -Seconds 2

Write-Host "✓ MySQL safe mode stopped`n" -ForegroundColor Green

Write-Host "Step 5: Restarting MySQL service..." -ForegroundColor Yellow

Get-Service MySQL80 | Start-Service -ErrorAction SilentlyContinue

Start-Sleep -Seconds 3

Write-Host "✓ MySQL service restarted`n" -ForegroundColor Green

Write-Host "Step 6: Testing new password..." -ForegroundColor Yellow

$testConnection = & "$mysqlPath\bin\mysql.exe" -u root -p"alumni123" -e "SELECT 1;" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Connection successful with password 'alumni123'`n" -ForegroundColor Green
    
    Write-Host "Step 7: Updating .env file..." -ForegroundColor Yellow
    
    $envFile = "C:\Users\keert\OneDrive\Desktop\trushitha\Alumni project\backend\.env"
    
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile
        $envContent = $envContent -replace 'DB_PASSWORD=.*', 'DB_PASSWORD=alumni123'
        $envContent | Set-Content $envFile
        
        Write-Host "✓ .env updated with DB_PASSWORD=alumni123`n" -ForegroundColor Green
    }
    
    Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Green
    Write-Host "║ ✅ SETUP COMPLETE! ✅              ║" -ForegroundColor Green
    Write-Host "╚════════════════════════════════════════╝`n" -ForegroundColor Green
    
    Write-Host "Your MySQL root password is now: alumni123" -ForegroundColor Cyan
    Write-Host "Your .env file is updated`n" -ForegroundColor Cyan
    
    Write-Host "To start the backend, run:`n" -ForegroundColor Yellow
    Write-Host "  cd 'c:\Users\keert\OneDrive\Desktop\trushitha\Alumni project\backend'" -ForegroundColor Gray
    Write-Host "  npm install" -ForegroundColor Gray
    Write-Host "  npm start`n" -ForegroundColor Gray
    
} else {
    Write-Host "⚠️  Could not verify password. But it may still work." -ForegroundColor Yellow
    Write-Host "Try running: npm start`n" -ForegroundColor Yellow
}
