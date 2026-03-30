@echo off
REM ========================================
REM MySQL Root Password Reset Script
REM Run as Administrator
REM ========================================

setlocal enabledelayedexpansion

echo.
echo Stopping MySQL service...
net stop MySQL80 /y

timeout /t 3 /nobreak

echo.
echo Starting MySQL in safe mode (no password)...

cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"

REM Start mysqld in a separate window
start "MySQL Safe Mode" mysqld.exe --skip-grant-tables

timeout /t 5 /nobreak

echo.
echo MySQL is running in safe mode. Now resetting password...

REM Connect and set new password
echo FLUSH PRIVILEGES; > reset.sql
echo ALTER USER "root"@"localhost" IDENTIFIED BY "alumni123"; >> reset.sql
echo EXIT; >> reset.sql

mysql.exe -u root < reset.sql

del reset.sql

echo.
echo Stopping MySQL safe mode (close the MySQL window manually or wait 5 seconds)...
timeout /t 5 /nobreak

taskkill /IM mysqld.exe /F >nul 2>&1

timeout /t 3 /nobreak

echo.
echo Restarting MySQL service normally...
net start MySQL80

timeout /t 3 /nobreak

echo.
echo Testing new password "alumni123"...
mysql.exe -u root -p"alumni123" -e "SELECT 1;" >nul 2>&1

if %errorlevel% equ 0 (
    echo ✓ Password reset successful!
    echo.
    echo Now updating .env file...
    
    REM Update .env file
    cd "C:\Users\keert\OneDrive\Desktop\trushitha\Alumni project\backend"
    
    REM Replace password in .env using PowerShell
    powershell -Command "(Get-Content '.env') -replace 'DB_PASSWORD=.*', 'DB_PASSWORD=alumni123' | Set-Content '.env'"
    
    echo ✓ .env file updated!
    echo.
    echo Your backend is ready to run. Use:
    echo   npm start
    
) else (
    echo ✗ Password reset failed. Check MySQL service manually.
)

pause
