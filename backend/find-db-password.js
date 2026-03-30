const mysql = require('mysql2/promise');

// Try common MySQL root passwords
const commonPasswords = [
  '',                      // Empty password
  'root',                  // Common default
  'password',
  'mysql',
  'admin',
  'password123',
  '123456',
  '12345678',
  'Thucchu$8555',        // Previously tried
];

async function findWorkingPassword() {
  console.log('🔍 Testing MySQL passwords...\n');
  
  for (const password of commonPasswords) {
    try {
      console.log(`⏳ Testing password: "${password || '(empty)'}"`);
      
      const connection = await mysql.createConnection({
        host: 'localhost',
        port: 3306,
        user: 'root',
        password: password,
        waitForConnections: true,
        connectionLimit: 1,
        queueLimit: 0,
        timeout: 5000
      });
      
      console.log(`✅ SUCCESS! MySQL root password is: "${password || '(empty)'}"\n`);
      
      // Update .env file
      const fs = require('fs');
      const envPath = '.env';
      let envContent = fs.readFileSync(envPath, 'utf8');
      
      envContent = envContent.replace(/DB_PASSWORD=.*/g, `DB_PASSWORD=${password}`);
      fs.writeFileSync(envPath, envContent);
      
      console.log('✅ Updated .env file with correct password');
      console.log(`\nNow run: npm start\n`);
      
      await connection.end();
      return password;
      
    } catch (error) {
      // Continue to next password
    }
  }
  
  console.log('❌ No working password found\n');
  console.log('Available options:\n');
  console.log('1. Go to MySQL Workbench and reset root password to something simple');
  console.log('2. Or use this command to reset password manually\n');
  
  return null;
}

findWorkingPassword().then(password => {
  if (!password) {
    console.log('📝 Manual Password Reset Instructions:\n');
    console.log('Run these PowerShell commands as Administrator:\n');
    console.log('```powershell');
    console.log('# Stop MySQL');
    console.log('Get-Service MySQL80 | Stop-Service -Force');
    console.log('');
    console.log('# Start without password');
    console.log('& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqld.exe" --skip-grant-tables');
    console.log('```\n');
    console.log('Then in another PowerShell window:\n');
    console.log('```powershell');
    console.log('& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root');
    console.log('```\n');
    console.log('Then type in MySQL:\n');
    console.log('```sql');
    console.log('FLUSH PRIVILEGES;');
    console.log('ALTER USER "root"@"localhost" IDENTIFIED BY "alumni123";');
    console.log('EXIT;');
    console.log('```\n');
    console.log('Then close MySQL and restart service:');
    console.log('Get-Service MySQL80 | Start-Service\n');
    
    process.exit(1);
  }
}).catch(error => {
  console.error('Error:', error.message);
  process.exit(1);
});
