import db from '../db.js';

export const createNotification = async ({
  userId,
  type,
  title,
  message,
  groupId = null,
  inviteId = null,
  metadata = null,
}) => {
  const [result] = await db.query(
    `INSERT INTO group_notifications
     (user_id, type, title, message, group_id, invite_id, metadata)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      type,
      title,
      message,
      groupId,
      inviteId,
      metadata ? JSON.stringify(metadata) : null,
    ]
  );
  return result.insertId;
};

export const getUserNotifications = async (userId, limit = 30) => {
  const [rows] = await db.query(
    `SELECT n.*, g.name AS group_name
     FROM group_notifications n
     LEFT JOIN \`groups\` g ON g.id = n.group_id
     WHERE n.user_id = ?
     ORDER BY n.created_at DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows.map((row) => ({
    ...row,
    is_read: Boolean(row.is_read),
    metadata: row.metadata ? JSON.parse(row.metadata) : null,
  }));
};

export const getUnreadCount = async (userId) => {
  const [rows] = await db.query(
    'SELECT COUNT(*) AS count FROM group_notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );
  return rows[0].count;
};

export const markAsRead = async (notificationId, userId) => {
  await db.query(
    'UPDATE group_notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [notificationId, userId]
  );
};

export const markAllAsRead = async (userId) => {
  await db.query(
    'UPDATE group_notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
    [userId]
  );
};
