import dotenv from 'dotenv';
import db from '../db.js';

dotenv.config();

try {
  const [cols] = await db.query("SHOW COLUMNS FROM users LIKE 'unique_friend_id'");
  console.log('unique_friend_id column:', cols.length ? 'EXISTS' : 'MISSING');
  const [users] = await db.query('SELECT id, email, unique_friend_id FROM users LIMIT 5');
  console.log('sample users:', users);
} catch (e) {
  console.error('Error:', e.message);
}
process.exit(0);
