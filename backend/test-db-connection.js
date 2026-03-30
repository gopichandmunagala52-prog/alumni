const mysql = require('mysql2/promise');
require('dotenv').config();

async function testDatabaseConnection() {
  console.log('\n🔍 Testing Database Connection...\n');
  
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = process.env.DB_PORT || 3306;
  const dbUser = process.env.DB_USER || 'root';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'alumni_db';

  console.log('📋 Testing with configuration:');
  console.log(`   Host: ${dbHost}`);
  console.log(`   Port: ${dbPort}`);
  console.log(`   User: ${dbUser}`);
  console.log(`   Password: ${dbPassword ? '***' : '(empty)'}\n`);

  let connection;
  try {
    console.log('⏳ Attempting connection...');
    connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
    });
    
    console.log('✅ Connection successful!\n');
    
    // Try to connect to the specific database
    try {
      const dbConnection = await mysql.createConnection({
        host: dbHost,
        port: dbPort,
        user: dbUser,
        password: dbPassword,
        database: dbName,
      });
      
      console.log(`✅ Database "${dbName}" exists and is accessible!\n`);
      
      // Check if alumni table exists
      try {
        const [rows] = await dbConnection.execute('SELECT COUNT(*) as count FROM alumni');
        console.log(`📊 Alumni table found with ${rows[0].count} users\n`);
      } catch (e) {
        console.log('⚠️  Alumni table not found - database needs setup\n');
      }
      
      await dbConnection.end();
    } catch (error) {
      if (error.code === 'ER_BAD_DB_ERROR') {
        console.log(`⚠️  Database "${dbName}" does not exist yet`);
        console.log(`   Run "node setup-db.js" to create it\n`);
      } else {
        console.log(`⚠️  Database error: ${error.message}\n`);
      }
    }
    
    await connection.end();
    
    console.log('✨ Your database credentials are CORRECT!');
    console.log('   You can now run: npm start\n');
    return true;
    
  } catch (error) {
    console.error('❌ Connection Failed!\n');
    console.error('Error:', error.message, '\n');
    
    console.error('🔧 TROUBLESHOOTING STEPS:\n');
    
    if (error.code === 'PROTOCOL_CONNECTION_LOST') {
      console.error('1. MySQL Server is not running');
      console.error('   Run: Get-Service MySQL80 | Start-Service\n');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('1. Cannot connect to MySQL at', dbHost + ':' + dbPort);
      console.error('   Check if MySQL is running\n');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('1. Username or password is incorrect');
      console.error('   Current: User="' + dbUser + '" Password="' + (dbPassword ? '***' : 'empty') + '"\n');
      console.error('2. Edit backend/.env file:');
      console.error('   DB_USER=root');
      console.error('   DB_PASSWORD=your_actual_mysql_password\n');
    } else {
      console.error('1. Unexpected error:', error.message);
      console.error('2. Check MySQL is running: Get-Service MySQL80 | Select-Object Status\n');
    }
    
    console.error('📝 Current .env settings:');
    const fs = require('fs');
    try {
      const envContent = fs.readFileSync('.env', 'utf8');
      envContent.split('\n').forEach(line => {
        if (line && !line.startsWith('JWT_SECRET')) {
          console.error('   ' + line);
        }
      });
    } catch (e) {
      console.error('   .env file not found');
    }
    
    console.error();
    return false;
  }
}

testDatabaseConnection().then(success => {
  if (!success) {
    console.error('❌ Fix the connection issues above, then try again');
    process.exit(1);
  }
  process.exit(0);
}).catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
