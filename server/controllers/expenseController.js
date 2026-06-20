import pool from '../db.js';
import * as groupModel from '../models/groupModel.js';
import * as notificationModel from '../models/notificationModel.js';

export const addExpense = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { group_id, description, amount, category, split_type = 'equal', notes = null, splits } = req.body;

    const membership = await groupModel.isGroupMember(group_id, req.user.id);
    if (!membership) {
      return res.status(403).json({ error: 'You must be a group member to add expenses' });
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO expenses (group_id, paid_by, description, amount, category, split_type, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [group_id, req.user.id, description, amount, category || 'Miscellaneous', split_type, notes]
    );

    const expenseId = result.insertId;

    for (const split of splits || []) {
      await connection.query(
        'INSERT INTO expense_splits (expense_id, user_id, split_amount, split_percentage, balance_status) VALUES (?, ?, ?, ?, ?)',
        [expenseId, split.user_id, split.split_amount, split.split_percentage || null, 'pending']
      );
    }

    await connection.commit();

    const [groupRows] = await pool.query('SELECT name FROM `groups` WHERE id = ?', [group_id]);
    const groupName = groupRows[0]?.name || 'group';
    const memberIds = await groupModel.getGroupMemberIds(group_id);

    for (const memberId of memberIds) {
      if (memberId === req.user.id) continue;
      await notificationModel.createNotification({
        userId: memberId,
        type: 'expense_added',
        title: 'New expense',
        message: `${req.user.full_name} added "${description}" (${amount}) in ${groupName}`,
        groupId: group_id,
        metadata: { expense_id: expenseId },
      });
    }

    const totalSpent = await groupModel.getGroupSpent(group_id);
    const [budgetRows] = await pool.query(
      'SELECT total_budget FROM group_budgets WHERE group_id = ?',
      [group_id]
    );
    const budget = Number(budgetRows[0]?.total_budget) || 0;
    if (budget > 0 && totalSpent > budget) {
      for (const memberId of memberIds) {
        await notificationModel.createNotification({
          userId: memberId,
          type: 'budget_exceeded',
          title: 'Budget exceeded',
          message: `${groupName} has exceeded its budget`,
          groupId: group_id,
        });
      }
    }

    res.status(201).json({ id: expenseId, message: 'Expense added' });
  } catch (error) {
    await connection.rollback();
    console.error('Expense Transaction Error:', error);
    res.status(500).json({ error: 'Failed to add expense' });
  } finally {
    connection.release();
  }
};

export const fetchExpenses = async (req, res) => {
  try {
    const [expenses] = await pool.query(
      `SELECT e.*, g.name as group_name, u.full_name as paid_by_name
      FROM expenses e
      JOIN \`groups\` g ON e.group_id = g.id
      JOIN users u ON e.paid_by = u.id
      JOIN group_members gm ON gm.group_id = g.id
      WHERE gm.user_id = ?
      ORDER BY e.date DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch personal expenses' });
  }
};
