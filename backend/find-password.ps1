# Simple MySQL Password Finder - No Admin Needed!

Write-Host "`n╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║    MySQL Password Finder (Safe to use)                     ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

if (!(Test-Path $mysqlExe)) {
    Write-Host "❌ MySQL not found. Install MySQL Community Server 8.0 first.`n" -ForegroundColor Red
    exit 1
}

Write-Host "Testing passwords..." -ForegroundColor Yellow
Write-Host ""

# Test common passwords
$passwords = @(
    "",
    "root",
    "password",
    "admin",
    "123456",
    "mysql",
    "1234",
    "test",
    "alumni",
    "alumni123",
    "Thucchu`$8555"
)

$found = $false

foreach ($pwd in $passwords) {
    $display = if ($pwd -eq "") { "[BLANK PASSWORD]" } else { "'$pwd'" }
    Write-Host "Testing $display ... " -NoNewline -ForegroundColor Gray
    
    $result = & $mysqlExe -u root -p"$pwd" -h localhost -e "SELECT 1;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ WORKS!" -ForegroundColor Green
        Write-Host ""
        Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
        Write-Host "║           FOUND! YOUR MYSQL PASSWORD IS:                   ║" -ForegroundColor Green
        if ($pwd -eq "") {
            Write-Host "║              [BLANK - NO PASSWORD]                         ║" -ForegroundColor Green
        } else {
            Write-Host "║                    '$pwd'" -ForegroundColor Green
        }
        Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green
        Write-Host ""
        
        # Update .env
        $envPath = "$(Split-Path -Parent $MyInvocation.MyCommand.Path)\.env"
        $content = Get-Content $envPath -Raw
        $content = $content -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$pwd"
        $content | Out-File $envPath -Encoding UTF8 -NoNewline
        
        Write-Host "✅ Updated .env with password: '$pwd'`n" -ForegroundColor Green
        $found = $true
        break
    } else {
        Write-Host "✗" -ForegroundColor Red
    }
}

if (!$found) {
    Write-Host ""
    Write-Host "⚠️  Password not found in common list!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Try these manual steps:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. Find your MySQL password (usually written during installation)" -ForegroundColor White
    Write-Host ""
    Write-Host "2. Edit the .env file:" -ForegroundColor White
    Write-Host "   Edit: c:\Users\keert\OneDrive\Desktop\trushitha\Alumni project\backend\.env" -ForegroundColor Gray
    Write-Host ""
    Write-Host "3. Change this line:" -ForegroundColor White
    Write-Host "   FROM: DB_PASSWORD=root" -ForegroundColor Gray
    Write-Host "   TO:   DB_PASSWORD=YOUR_ACTUAL_PASSWORD" -ForegroundColor Gray
    Write-Host ""
    Write-Host "4. Save and run: .\start.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "OR run the reset script (needs Admin):" -ForegroundColor Yellow
    Write-Host "   .\fix-mysql-password.ps1" -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "Now run these SQL commands:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   1. .\setup-db.ps1   (creates database)" -ForegroundColor White
    Write-Host "   2. .\start.ps1      (starts backend)" -ForegroundColor White
    Write-Host ""
}
