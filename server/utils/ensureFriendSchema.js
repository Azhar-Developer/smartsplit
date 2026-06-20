import db from '../db.js';
import { generateUniqueFriendId } from './generateFriendId.js';

const columnExists = async (table, column) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].count > 0;
};

export const ensureFriendSchema = async () => {
  if (!(await columnExists('users', 'unique_friend_id'))) {
    await db.query(
      'ALTER TABLE users ADD COLUMN unique_friend_id VARCHAR(20) NULL UNIQUE AFTER email'
    );
    console.log('[DB] Added users.unique_friend_id column');
  }

  if (!(await columnExists('users', 'profile_image'))) {
    await db.query('ALTER TABLE users ADD COLUMN profile_image TEXT NULL');
    console.log('[DB] Added users.profile_image column');
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS friend_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_request_pair (sender_id, receiver_id),
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_receiver_status (receiver_id, status),
      INDEX idx_sender_status (sender_id, status)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS friends (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      friend_user_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_friend_pair (user_id, friend_user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (friend_user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_friend_user_id (friend_user_id)
    )
  `);

  const [usersWithoutId] = await db.query(
    'SELECT id FROM users WHERE unique_friend_id IS NULL OR unique_friend_id = ""'
  );

  for (const row of usersWithoutId) {
    const unique_friend_id = await generateUniqueFriendId();
    await db.query('UPDATE users SET unique_friend_id = ? WHERE id = ?', [
      unique_friend_id,
      row.id,
    ]);
  }

  if (usersWithoutId.length > 0) {
    console.log(`[DB] Backfilled unique_friend_id for ${usersWithoutId.length} user(s)`);
  }
};
