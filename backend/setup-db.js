const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
  console.log('\n🔄 Starting Database Setup...\n');
  
  // Read credentials from .env
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = process.env.DB_PORT || 3306;
  const dbUser = process.env.DB_USER || 'root';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'alumni_db';

  console.log('📋 Database Configuration:');
  console.log(`   Host: ${dbHost}`);
  console.log(`   Port: ${dbPort}`);
  console.log(`   User: ${dbUser}`);
  console.log(`   Database: ${dbName}`);
  console.log(`   Password: ${dbPassword ? '***' : '(empty)'}\n`);

  // Read the schema file
  let schema;
  try {
    schema = fs.readFileSync('./scripts/schema.sql', 'utf8');
    console.log('✓ Schema file loaded\n');
  } catch (error) {
    console.error('❌ Error reading schema.sql:', error.message);
    process.exit(1);
  }

  let connection;
  try {
    // Create a connection to MySQL (without specifying a database)
    console.log('⏳ Connecting to MySQL...');
    connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
    });
    console.log('✓ Connected to MySQL\n');
  } catch (error) {
    console.error('❌ Connection Failed:', error.message);
    console.error('\n🔧 TROUBLESHOOTING:\n');
    console.error('1. Verify MySQL is running:');
    console.error('   Get-Service MySQL80 | Select-Object Status\n');
    console.error('2. Check .env file has correct credentials:');
    console.error('   DB_USER=root');
    console.error('   DB_PASSWORD=your_actual_password\n');
    console.error('3. Ensure the password in .env matches your MySQL root password\n');
    console.error('4. If you forgot the password, you may need to reset it\n');
    process.exit(1);
  }

  try {
    // Split the schema into individual statements
    const statements = schema.split(';').filter(stmt => stmt.trim());
    
    console.log(`⏳ Executing ${statements.length} SQL statements...\n`);
    let executedCount = 0;

    for (const statement of statements) {
      const trimmedStmt = statement.trim();
      if (trimmedStmt) {
        try {
          await connection.execute(trimmedStmt);
          executedCount++;
          
          // Show progress for main operations
          if (trimmedStmt.includes('CREATE DATABASE') || 
              trimmedStmt.includes('CREATE TABLE') || 
              trimmedStmt.includes('ALTER TABLE')) {
            console.log(`✓ ${trimmedStmt.substring(0, 60)}...`);
          }
        } catch (error) {
          // Ignore some common non-critical errors
          if (error.code === 'ER_DB_CREATE_EXISTS') {
            console.log(`⚠️  Database already exists (OK)`);
          } else if (error.code === 'ER_TABLE_EXISTS_ERROR') {
            console.log(`⚠️  Table already exists (OK)`);
          } else if (error.message.includes('already exists')) {
            // Ignore duplicate warnings
            console.log(`⚠️  ${error.message.substring(0, 50)}... (OK)`);
          } else {
            console.error(`❌ Error in statement: ${trimmedStmt.substring(0, 50)}...`);
            console.error(`   ${error.message}\n`);
          }
        }
      }
    }
    
    console.log(`\n✅ Database setup completed successfully!`);
    console.log(`   Executed: ${executedCount} statements`);
    console.log(`   Database: ${dbName} is ready\n`);
    
  } catch (error) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run setup
setupDatabase().catch(error => {
  console.error('❌ Unexpected error:', error.message);
  process.exit(1);
});
