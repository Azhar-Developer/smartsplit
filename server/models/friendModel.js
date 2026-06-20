import db from '../db.js';

export const areFriends = async (userId, otherUserId) => {
  const [rows] = await db.query(
    `SELECT id FROM friends
     WHERE user_id = ? AND friend_user_id = ?
     LIMIT 1`,
    [userId, otherUserId]
  );
  return rows.length > 0;
};

export const getPendingRequestBetween = async (userA, userB) => {
  const [rows] = await db.query(
    `SELECT * FROM friend_requests
     WHERE status = 'pending'
       AND (
         (sender_id = ? AND receiver_id = ?)
         OR (sender_id = ? AND receiver_id = ?)
       )
     LIMIT 1`,
    [userA, userB, userB, userA]
  );
  return rows[0] || null;
};

export const getRequestById = async (requestId) => {
  const [rows] = await db.query('SELECT * FROM friend_requests WHERE id = ?', [requestId]);
  return rows[0] || null;
};

export const getRequestByPair = async (senderId, receiverId) => {
  const [rows] = await db.query(
    'SELECT * FROM friend_requests WHERE sender_id = ? AND receiver_id = ? LIMIT 1',
    [senderId, receiverId]
  );
  return rows[0] || null;
};

export const createFriendRequest = async (senderId, receiverId) => {
  const existing = await getRequestByPair(senderId, receiverId);
  if (existing) {
    if (existing.status === 'rejected') {
      await db.query(
        `UPDATE friend_requests SET status = 'pending', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [existing.id]
      );
      return existing.id;
    }
    throw Object.assign(new Error('Request exists'), { code: 'REQUEST_EXISTS' });
  }

  const [result] = await db.query(
    `INSERT INTO friend_requests (sender_id, receiver_id, status)
     VALUES (?, ?, 'pending')`,
    [senderId, receiverId]
  );
  return result.insertId;
};

export const updateRequestStatus = async (requestId, status) => {
  await db.query('UPDATE friend_requests SET status = ? WHERE id = ?', [status, requestId]);
};

export const addFriendshipPair = async (userId, friendUserId) => {
  await db.query(
    `INSERT IGNORE INTO friends (user_id, friend_user_id) VALUES (?, ?), (?, ?)`,
    [userId, friendUserId, friendUserId, userId]
  );
};

export const removeFriendshipPair = async (userId, friendUserId) => {
  await db.query(
    `DELETE FROM friends
     WHERE (user_id = ? AND friend_user_id = ?)
        OR (user_id = ? AND friend_user_id = ?)`,
    [userId, friendUserId, friendUserId, userId]
  );
};

export const listFriends = async (userId) => {
  const [rows] = await db.query(
    `SELECT f.id AS friendship_id, f.created_at AS friends_since,
            u.id, u.full_name, u.email, u.unique_friend_id,
            COALESCE(u.profile_image, u.profile_picture) AS profile_image
     FROM friends f
     JOIN users u ON u.id = f.friend_user_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows;
};

export const listIncomingRequests = async (userId) => {
  const [rows] = await db.query(
    `SELECT fr.id, fr.sender_id, fr.receiver_id, fr.status, fr.created_at,
            u.id AS user_id, u.full_name, u.email, u.unique_friend_id,
            COALESCE(u.profile_image, u.profile_picture) AS profile_image
     FROM friend_requests fr
     JOIN users u ON u.id = fr.sender_id
     WHERE fr.receiver_id = ? AND fr.status = 'pending'
     ORDER BY fr.created_at DESC`,
    [userId]
  );
  return rows.map((row) => ({
    id: row.id,
    sender_id: row.sender_id,
    receiver_id: row.receiver_id,
    status: row.status,
    created_at: row.created_at,
    user: {
      id: row.user_id,
      full_name: row.full_name,
      email: row.email,
      unique_friend_id: row.unique_friend_id,
      profile_image: row.profile_image,
    },
  }));
};

export const listOutgoingRequests = async (userId) => {
  const [rows] = await db.query(
    `SELECT fr.id, fr.created_at,
            u.id AS user_id, u.full_name, u.email, u.unique_friend_id,
            COALESCE(u.profile_image, u.profile_picture) AS profile_image
     FROM friend_requests fr
     JOIN users u ON u.id = fr.receiver_id
     WHERE fr.sender_id = ? AND fr.status = 'pending'
     ORDER BY fr.created_at DESC`,
    [userId]
  );
  return rows.map((row) => ({
    id: row.id,
    created_at: row.created_at,
    user: {
      id: row.user_id,
      full_name: row.full_name,
      email: row.email,
      unique_friend_id: row.unique_friend_id,
      profile_image: row.profile_image,
    },
  }));
};
