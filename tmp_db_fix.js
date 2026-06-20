import mysql from 'mysql2/promise';

async function fixDb() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'splitsmart',
    });

    await connection.query('ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NULL');
    console.log('Successfully altered users table password to NULL');
    await connection.end();
  } catch (error) {
    console.error('Migration error:', error);
  }
}

fixDb();
