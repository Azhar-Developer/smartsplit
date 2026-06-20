import pool from '../db.js';

const PREFIXES = ['SSAI', 'SPLIT', 'SMRT', 'EXPS'];
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const randomSuffix = (length = 5) => {
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += CHARSET[Math.floor(Math.random() * CHARSET.length)];
  }
  return result;
};

export const generateFriendIdCandidate = () => {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  return `${prefix}${randomSuffix(5)}`;
};

export const generateUniqueFriendId = async () => {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = generateFriendIdCandidate();
    const [rows] = await pool.query(
      'SELECT id FROM users WHERE unique_friend_id = ? LIMIT 1',
      [candidate]
    );
    if (rows.length === 0) {
      return candidate;
    }
  }
  throw new Error('Unable to generate unique friend ID');
};
