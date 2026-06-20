import db from '../db.js';
import { generateUniqueFriendId } from '../utils/generateFriendId.js';

const publicUserFields = `
  id, full_name, email, unique_friend_id,
  profile_picture, profile_image, created_at
`;

export const findUserByEmail = async (email) => {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
};

export const findUserById = async (id) => {
  const [rows] = await db.query(`SELECT ${publicUserFields} FROM users WHERE id = ?`, [id]);
  return rows[0] || null;
};

export const findUserByFriendId = async (uniqueFriendId) => {
  const [rows] = await db.query(
    `SELECT ${publicUserFields} FROM users WHERE UPPER(unique_friend_id) = UPPER(?) LIMIT 1`,
    [uniqueFriendId.trim()]
  );
  return rows[0] || null;
};

export const createUser = async (userData) => {
  const { full_name, email, password, profile_picture, profile_image } = userData;
  const unique_friend_id = await generateUniqueFriendId();
  const avatar = profile_image || profile_picture || null;

  const [result] = await db.query(
    `INSERT INTO users (full_name, email, unique_friend_id, password, profile_picture, profile_image)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [full_name, email, unique_friend_id, password, avatar, avatar]
  );
  return result.insertId;
};

export const ensureUserHasFriendId = async (userId) => {
  const [rows] = await db.query(
    'SELECT unique_friend_id FROM users WHERE id = ?',
    [userId]
  );
  if (!rows[0]?.unique_friend_id) {
    const unique_friend_id = await generateUniqueFriendId();
    await db.query('UPDATE users SET unique_friend_id = ? WHERE id = ?', [
      unique_friend_id,
      userId,
    ]);
    return unique_friend_id;
  }
  return rows[0].unique_friend_id;
};
