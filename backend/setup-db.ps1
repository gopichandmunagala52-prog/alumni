# Simple Database Setup for Alumni Project
# Run this FIRST before starting the backend

param(
    [string]$DBPassword = "root",
    [string]$DBUser = "root",
    [string]$DBName = "alumni_db"
)

Write-Host "`n===============================================" -ForegroundColor Cyan
Write-Host "  Alumni Project - Database Setup" -ForegroundColor Cyan
Write-Host "===============================================`n" -ForegroundColor Cyan

# Step 1: Check MySQL
Write-Host "[1] Checking MySQL service..." -ForegroundColor Yellow
$mysqlService = Get-Service MySQL80 -ErrorAction SilentlyContinue
if (!$mysqlService) {
    Write-Host "❌ ERROR: MySQL80 service not found!" -ForegroundColor Red
    Write-Host "Please install MySQL Community Server 8.0 first" -ForegroundColor Red
    exit 1
}

if ($mysqlService.Status -ne "Running") {
    Write-Host "⏳ Starting MySQL service..." -ForegroundColor Yellow
    Start-Service MySQL80 -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 5
}
Write-Host "✅ MySQL is running`n" -ForegroundColor Green

# Step 2: Find MySQL executable
Write-Host "[2] Finding MySQL executable..." -ForegroundColor Yellow
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
if (!(Test-Path $mysqlExe)) {
    # Try common installation paths
    $possible = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "C:\mysql\bin\mysql.exe"
    )
    $found = $false
    foreach ($path in $possible) {
        if (Test-Path $path) {
            $mysqlExe = $path
            $found = $true
            break
        }
    }
    if (!$found) {
        Write-Host "❌ MySQL executable not found" -ForegroundColor Red
        exit 1
    }
}
Write-Host "✅ Found MySQL at: $mysqlExe`n" -ForegroundColor Green

# Step 3: Test connection
Write-Host "[3] Testing MySQL connection..." -ForegroundColor Yellow
try {
    $result = & $mysqlExe -u $DBUser -p"$DBPassword" -h localhost -e "SELECT 1;" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Connected successfully`n" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Connection test response: $result" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Could not connect: $_" -ForegroundColor Yellow
}

# Step 4: Create database and tables
Write-Host "[4] Creating database and tables..." -ForegroundColor Yellow

$sqlScript = @"
-- Create database
CREATE DATABASE IF NOT EXISTS $DBName CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE $DBName;

-- Alumni table
CREATE TABLE IF NOT EXISTS alumni (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  user_type VARCHAR(50) DEFAULT 'Alumni',
  year_of_studying VARCHAR(50) NULL,
  student_id VARCHAR(50) NULL UNIQUE,
  alumni_id VARCHAR(50) NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  graduation_year YEAR NULL,
  company VARCHAR(255) NULL,
  job_title VARCHAR(255) NULL,
  location VARCHAR(255) NULL,
  bio TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  time VARCHAR(20),
  location VARCHAR(255),
  type VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  company VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  description TEXT,
  application_link VARCHAR(500),
  category VARCHAR(100),
  posted_by INT UNSIGNED NULL,
  posted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (posted_by) REFERENCES alumni(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Job reactions table
CREATE TABLE IF NOT EXISTS job_reactions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_id INT UNSIGNED NOT NULL,
  alumni_id INT UNSIGNED NOT NULL,
  reaction_type ENUM('like', 'dislike') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE,
  UNIQUE KEY unique_reaction (job_id, alumni_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Job applications table
CREATE TABLE IF NOT EXISTS job_applications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_id INT UNSIGNED NOT NULL,
  alumni_id INT UNSIGNED NOT NULL,
  application_status VARCHAR(50) DEFAULT 'pending',
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE,
  UNIQUE KEY unique_application (job_id, alumni_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  participant1_id INT UNSIGNED NOT NULL,
  participant2_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (participant1_id) REFERENCES alumni(id) ON DELETE CASCADE,
  FOREIGN KEY (participant2_id) REFERENCES alumni(id) ON DELETE CASCADE,
  UNIQUE KEY unique_conversation (participant1_id, participant2_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES alumni(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SHOW TABLES;
"@

# Save to temp file
$tempFile = "$env:TEMP\alumni_setup.sql"
$sqlScript | Out-File -FilePath $tempFile -Encoding UTF8

# Execute SQL
try {
    $output = & $mysqlExe -u $DBUser -p"$DBPassword" -h localhost < $tempFile 2>&1
    Write-Host "✅ Database setup completed`n" -ForegroundColor Green
    Write-Host "Output:" -ForegroundColor Gray
    Write-Host "$output`n" -ForegroundColor Gray
} catch {
    Write-Host "❌ Error: $_" -ForegroundColor Red
    exit 1
} finally {
    Remove-Item $tempFile -Force -ErrorAction SilentlyContinue
}

# Step 5: Insert test data
Write-Host "[5] Inserting test user data..." -ForegroundColor Yellow

# Password hash for 'password123' using bcrypt
$testDataScript = @"
USE $DBName;

-- Insert test users (passwords hashed with bcrypt for 'password123')
INSERT IGNORE INTO alumni (name, email, password, user_type, student_id, alumni_id) VALUES
('John Student', 'student@test.com', '\$2a\$10\$4U7J8KdQ.DJzQvqI5qZ4L.K4hL8.8vF9qM2pB1nR3sT9xY7bK9wHu', 'Current Student', 'ST001', NULL),
('Alice Alumni', 'alumni@test.com', '\$2a\$10\$4U7J8KdQ.DJzQvqI5qZ4L.K4hL8.8vF9qM2pB1nR3sT9xY7bK9wHu', 'Alumni', NULL, 'AL001');

SELECT * FROM alumni;
"@

$tempFile = "$env:TEMP\alumni_test_data.sql"
$testDataScript | Out-File -FilePath $tempFile -Encoding UTF8

try {
    $output = & $mysqlExe -u $DBUser -p"$DBPassword" -h localhost < $tempFile 2>&1
    Write-Host "✅ Test data inserted`n" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Warning: Could not insert test data: $_" -ForegroundColor Yellow
} finally {
    Remove-Item $tempFile -Force -ErrorAction SilentlyContinue
}

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "✅ DATABASE SETUP COMPLETE!" -ForegroundColor Green
Write-Host "===============================================`n" -ForegroundColor Cyan
Write-Host "Test Credentials:" -ForegroundColor Green
Write-Host "  Student: student@test.com / password123 (Student ID: ST001)" -ForegroundColor White
Write-Host "  Alumni: alumni@test.com / password123 (Alumni ID: AL001)" -ForegroundColor White
Write-Host "`nNext Steps:" -ForegroundColor Yellow
Write-Host "  1. Run: npm install" -ForegroundColor White
Write-Host "  2. Run: node app.js" -ForegroundColor White
Write-Host "  3. Visit: http://localhost:3000`n" -ForegroundColor White
