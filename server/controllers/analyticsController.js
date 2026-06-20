import db from '../db.js';
import { exec } from 'child_process';
import util from 'util';
import path from 'path';

const execAsync = util.promisify(exec);

const CATEGORIES = ['Food', 'Travel', 'Shopping', 'Rent', 'Entertainment', 'Fuel', 'Bills', 'Others'];

// Generates 6 months of realistic dummy expenses for the requester
export const generateDummyData = async (req, res) => {
  try {
    const userId = req.user.id;
    const connection = await db.getConnection();

    await connection.beginTransaction();

    // 1. Ensure a dummy group exists
    const [groups] = await connection.query('SELECT id FROM `groups` WHERE name = "AI Generated History" AND created_by = ? LIMIT 1', [userId]);
    let groupId;
    if (groups.length > 0) {
      groupId = groups[0].id;
    } else {
      const [newGroup] = await connection.query(
        'INSERT INTO `groups` (name, description, category, created_by) VALUES (?, ?, "AI Simulation", ?)',
        ['AI Generated History', 'System generated group for ML testing', userId]
      );
      groupId = newGroup.insertId;
      await connection.query('INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, "admin")', [groupId, userId]);
    }

    // 2. Clear old dummy data for this group to avoid exponential bloat if run multiple times
    const [oldExpenses] = await connection.query('SELECT id FROM expenses WHERE group_id = ?', [groupId]);
    if (oldExpenses.length > 0) {
      const expenseIds = oldExpenses.map(e => e.id);
      await connection.query('DELETE FROM expense_splits WHERE expense_id IN (?)', [expenseIds]);
      await connection.query('DELETE FROM expenses WHERE group_id = ?', [groupId]);
    }

    // 3. Generate 60 transactions over the last 6 months
    const today = new Date();
    
    for (let i = 0; i < 60; i++) {
      // Random date between 0 and 180 days ago
      const daysAgo = Math.floor(Math.random() * 180);
      let date = new Date(today);
      date.setDate(date.getDate() - daysAgo);
      const formattedDate = date.toISOString().slice(0, 19).replace('T', ' ');
      
      const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
      
      // Variable base amounts per category
      let baseAmount = Math.floor(Math.random() * 1500) + 100;
      if (category === 'Rent') baseAmount = 15000 + Math.floor(Math.random() * 5000);
      if (category === 'Travel') baseAmount = 3000 + Math.floor(Math.random() * 7000);
      if (category === 'Shopping') baseAmount = 2000 + Math.floor(Math.random() * 8000);

      const amount = baseAmount + (Math.random() * 100);

      const [expenseRes] = await connection.query(
        `INSERT INTO expenses (group_id, paid_by, description, amount, category, split_type, notes, date, created_at)
         VALUES (?, ?, ?, ?, ?, 'equal', 'Dummy data', ?, ?)`,
        [groupId, userId, `Dummy ${category} Expense`, amount, category, formattedDate, formattedDate]
      );

      // AI Simulation: All dummy data is paid by you but split entirely to you (100% individual expense proxy)
      await connection.query(
        `INSERT INTO expense_splits (expense_id, user_id, split_amount, balance_status)
         VALUES (?, ?, ?, 'settled')`,
        [expenseRes.insertId, userId, amount]
      );
    }
    
    await connection.commit();
    connection.release();

    res.json({ message: 'Dummy data instantiated successfully! 60 transactions created.' });
  } catch (error) {
    console.error('generateDummyData error:', error);
    res.status(500).json({ error: 'Failed to generate dummy data' });
  }
};

export const getAnalyticsDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    // Monthly aggregations for charts
    const [monthlyData] = await db.query(`
      SELECT 
        DATE_FORMAT(e.date, '%Y-%m') as month, 
        SUM(e.amount) as spent
      FROM expenses e 
      JOIN expense_splits es ON e.id = es.expense_id
      WHERE es.user_id = ?
      GROUP BY month
      ORDER BY month ASC
      LIMIT 12
    `, [userId]);

    // Category aggregations for the current month
    const currentMonth = new Date().toISOString().slice(0, 7);
    const [categoryData] = await db.query(`
      SELECT e.category, SUM(e.amount) as amount
      FROM expenses e 
      JOIN expense_splits es ON e.id = es.expense_id
      WHERE es.user_id = ? AND DATE_FORMAT(e.date, '%Y-%m') = ?
      GROUP BY e.category
    `, [userId, currentMonth]);

    const formattedMonthly = monthlyData.map(d => ({
      name: d.month,
      spent: Number(d.spent).toFixed(2)
    }));

    const formattedCategory = categoryData.map(d => ({
      name: d.category,
      value: Number(d.amount)
    }));

    // A fast summary of totals
    let currentMonthSpend = formattedMonthly.length > 0 ? Number(formattedMonthly[formattedMonthly.length - 1].spent) : 0;
    let prevMonthSpend = formattedMonthly.length > 1 ? Number(formattedMonthly[formattedMonthly.length - 2].spent) : 0;
    
    res.json({
      monthlyTrends: formattedMonthly,
      categorySplit: formattedCategory,
      summary: {
        currentMonthSpend,
        prevMonthSpend,
        percentChange: prevMonthSpend ? (((currentMonthSpend - prevMonthSpend) / prevMonthSpend) * 100).toFixed(1) : 0
      }
    });
  } catch(e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
};

export const getTransactionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(`
      SELECT e.*, g.name as group_name
      FROM expenses e
      JOIN expense_splits es ON e.id = es.expense_id
      LEFT JOIN \`groups\` g ON e.group_id = g.id
      WHERE es.user_id = ?
      ORDER BY e.date DESC
      LIMIT 100
    `, [userId]);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error fetching history' });
  }
};

export const runAIPredictions = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch raw transaction data to feed the ML model
    const [history] = await db.query(`
      SELECT e.amount, e.category, e.date 
      FROM expenses e 
      JOIN expense_splits es ON e.id = es.expense_id 
      WHERE es.user_id = ?
      ORDER BY e.date ASC
    `, [userId]);

    if (history.length < 5) {
      return res.json({ 
        predictedTotal: null, 
        risks: [], 
        suggestions: ['Not enough data to calculate AI predictions. Generate dummy data or add more expenses!']
      });
    }

    // 2. Write the JSON payload to memory or pass it quickly as arg (we pass as JSON string)
    const payload = JSON.stringify(history);
    
    // 3. Execute python subprocess
    const pythonScriptPath = path.join(process.cwd(), 'ai_engine', 'predict.py');
    
    // Wrapping the payload securely isn't trivial via shell args, so we pipe via stdin or just pass tempfile.
    // For direct passing, we'll base64 encode or pass as env.
    const runPy = async () => {
      const { stdout } = await execAsync(`python "${pythonScriptPath}"`, {
        env: { ...process.env, AI_PAYLOAD: payload }
      });
      return stdout;
    }
    
    const output = await runPy();
    const result = JSON.parse(output);

    // 4. Update Prediction Logs (simulate caching the output)
    /* 
       We could insert into prediction_logs here to track histories!
    */

    res.json(result);
  } catch (err) {
    console.error('Python Error:', err);
    res.status(500).json({ error: 'AI subsystem failed', details: err.message });
  }
};
