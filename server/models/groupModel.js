import db from '../db.js';

const USER_PREVIEW = `
  u.id, u.full_name, u.email, u.unique_friend_id,
  COALESCE(u.profile_image, u.profile_picture) AS profile_image
`;

export const areFriends = async (userId, friendId) => {
  const [rows] = await db.query(
    'SELECT id FROM friends WHERE user_id = ? AND friend_user_id = ? LIMIT 1',
    [userId, friendId]
  );
  return rows.length > 0;
};

export const isGroupMember = async (groupId, userId) => {
  const [rows] = await db.query(
    'SELECT role FROM group_members WHERE group_id = ? AND user_id = ? LIMIT 1',
    [groupId, userId]
  );
  return rows[0] || null;
};

export const isGroupAdmin = async (groupId, userId) => {
  const member = await isGroupMember(groupId, userId);
  return member?.role === 'admin';
};

export const createGroup = async (data, creatorId) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const {
      name,
      description,
      category,
      group_image,
      currency,
      trip_budget,
    } = data;

    const [groupResult] = await connection.query(
      `INSERT INTO \`groups\`
       (name, description, category, group_image, currency, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name,
        description || '',
        category || 'Friends',
        group_image || null,
        currency || 'INR',
        creatorId,
      ]
    );

    const groupId = groupResult.insertId;

    await connection.query(
      `INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'admin')`,
      [groupId, creatorId]
    );

    await connection.query(
      `INSERT INTO group_budgets (group_id, total_budget, updated_by) VALUES (?, ?, ?)`,
      [groupId, Number(trip_budget) || 0, creatorId]
    );

    await connection.commit();
    return groupId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getGroupSpent = async (groupId) => {
  const [rows] = await db.query(
    'SELECT COALESCE(SUM(amount), 0) AS spent FROM expenses WHERE group_id = ?',
    [groupId]
  );
  return Number(rows[0].spent);
};

export const getUserGroups = async (userId) => {
  const [groups] = await db.query(
    `SELECT g.*, gm.role AS my_role,
      gb.total_budget,
      (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) AS member_count,
      (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE group_id = g.id) AS total_spent,
      (SELECT COUNT(*) FROM settlements s WHERE s.group_id = g.id AND s.status = 'pending') AS pending_count
     FROM \`groups\` g
     JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = ?
     LEFT JOIN group_budgets gb ON gb.group_id = g.id
     ORDER BY g.created_at DESC`,
    [userId]
  );

  return groups.map((g) => {
    const totalBudget = Number(g.total_budget) || 0;
    const totalSpent = Number(g.total_spent) || 0;
    const remaining = totalBudget - totalSpent;
    return {
      ...g,
      total_budget: totalBudget,
      total_spent: totalSpent,
      remaining_budget: remaining,
      budget_exceeded: totalBudget > 0 && totalSpent > totalBudget,
      member_count: Number(g.member_count) || 0,
      pending_count: Number(g.pending_count) || 0,
    };
  });
};

export const getGroupDetail = async (groupId, userId) => {
  const membership = await isGroupMember(groupId, userId);
  if (!membership) return null;

  const [groups] = await db.query(
    `SELECT g.*, gb.total_budget, gb.updated_at AS budget_updated_at
     FROM \`groups\` g
     LEFT JOIN group_budgets gb ON gb.group_id = g.id
     WHERE g.id = ?`,
    [groupId]
  );
  if (!groups[0]) return null;

  const group = groups[0];
  const totalSpent = await getGroupSpent(groupId);
  const totalBudget = Number(group.total_budget) || 0;

  const [members] = await db.query(
    `SELECT gm.role, gm.joined_at, ${USER_PREVIEW}
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = ?
     ORDER BY FIELD(gm.role, 'admin', 'member'), gm.joined_at ASC`,
    [groupId]
  );

  const [recentExpenses] = await db.query(
    `SELECT e.*, u.full_name AS paid_by_name
     FROM expenses e
     JOIN users u ON u.id = e.paid_by
     WHERE e.group_id = ?
     ORDER BY e.date DESC LIMIT 8`,
    [groupId]
  );

  const [pendingSettlements] = await db.query(
    `SELECT COUNT(*) AS count FROM settlements WHERE group_id = ? AND status = 'pending'`,
    [groupId]
  );

  const [balance] = await db.query(
    `SELECT
      COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.group_id = ? AND e.paid_by = ?), 0)
      - COALESCE((
        SELECT SUM(es.split_amount) FROM expense_splits es
        JOIN expenses e ON e.id = es.expense_id
        WHERE e.group_id = ? AND es.user_id = ?
      ), 0) AS my_balance`,
    [groupId, userId, groupId, userId]
  );

  return {
    ...group,
    my_role: membership.role,
    total_spent: totalSpent,
    remaining_budget: totalBudget - totalSpent,
    budget_exceeded: totalBudget > 0 && totalSpent > totalBudget,
    budget_percent: totalBudget > 0 ? Math.min(100, (totalSpent / totalBudget) * 100) : 0,
    member_count: members.length,
    members,
    recent_expenses: recentExpenses,
    pending_settlements: Number(pendingSettlements[0].count) || 0,
    my_balance: Number(balance[0].my_balance) || 0,
  };
};

export const getPendingGroupInvites = async (userId) => {
  const [rows] = await db.query(
    `SELECT gi.*, g.name AS group_name, g.category, g.group_image, g.description,
            inviter.full_name AS inviter_name,
            COALESCE(inviter.profile_image, inviter.profile_picture) AS inviter_image
     FROM group_invites gi
     JOIN \`groups\` g ON g.id = gi.group_id
     JOIN users inviter ON inviter.id = gi.inviter_id
     WHERE gi.invitee_id = ? AND gi.status = 'pending'
     ORDER BY gi.created_at DESC`,
    [userId]
  );
  return rows;
};

export const getInviteById = async (inviteId) => {
  const [rows] = await db.query('SELECT * FROM group_invites WHERE id = ?', [inviteId]);
  return rows[0] || null;
};

export const createGroupInvite = async (groupId, inviterId, inviteeId) => {
  const [result] = await db.query(
    `INSERT INTO group_invites (group_id, inviter_id, invitee_id, status)
     VALUES (?, ?, ?, 'pending')`,
    [groupId, inviterId, inviteeId]
  );
  return result.insertId;
};

export const getExistingInvite = async (groupId, inviteeId) => {
  const [rows] = await db.query(
    'SELECT * FROM group_invites WHERE group_id = ? AND invitee_id = ? LIMIT 1',
    [groupId, inviteeId]
  );
  return rows[0] || null;
};

export const acceptGroupInvite = async (inviteId, inviteeId) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [invites] = await connection.query(
      'SELECT * FROM group_invites WHERE id = ? AND invitee_id = ? AND status = ?',
      [inviteId, inviteeId, 'pending']
    );
    const invite = invites[0];
    if (!invite) {
      await connection.rollback();
      return null;
    }

    await connection.query(
      `INSERT IGNORE INTO group_members (group_id, user_id, role) VALUES (?, ?, 'member')`,
      [invite.group_id, inviteeId]
    );

    await connection.query(
      `UPDATE group_invites SET status = 'accepted', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [inviteId]
    );

    await connection.commit();
    return invite;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const rejectGroupInvite = async (inviteId, inviteeId) => {
  const [result] = await db.query(
    `UPDATE group_invites SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND invitee_id = ? AND status = 'pending'`,
    [inviteId, inviteeId]
  );
  return result.affectedRows > 0;
};

export const removeGroupMember = async (groupId, memberId) => {
  await db.query(
    'DELETE FROM group_members WHERE group_id = ? AND user_id = ? AND role != ?',
    [groupId, memberId, 'admin']
  );
};

export const updateGroup = async (groupId, data) => {
  const { name, description, category, group_image, currency } = data;
  await db.query(
    `UPDATE \`groups\`
     SET name = ?, description = ?, category = ?, group_image = ?, currency = ?
     WHERE id = ?`,
    [name, description, category, group_image, currency, groupId]
  );
};

export const updateGroupBudget = async (groupId, totalBudget, userId) => {
  await db.query(
    `INSERT INTO group_budgets (group_id, total_budget, updated_by)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE total_budget = VALUES(total_budget), updated_by = VALUES(updated_by)`,
    [groupId, totalBudget, userId]
  );
};

export const deleteGroup = async (groupId) => {
  await db.query('DELETE FROM \`groups\` WHERE id = ?', [groupId]);
};

export const getGroupMemberIds = async (groupId) => {
  const [rows] = await db.query(
    'SELECT user_id FROM group_members WHERE group_id = ?',
    [groupId]
  );
  return rows.map((r) => r.user_id);
};
