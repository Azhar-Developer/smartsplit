import fs from 'fs';
import mysql from 'mysql2/promise';
import path from 'path';

async function init() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      multipleStatements: true
    });
    const sql = fs.readFileSync(path.join(process.cwd(), 'database/schema.sql'), 'utf-8');
    await connection.query(sql);
    console.log('Database reconstructed with new schema perfectly!');
    await connection.end();
    process.exit(0);
  } catch (err) {
    console.error('Schema initialization failed:', err);
    process.exit(1);
  }
}
init().catch(console.error);
