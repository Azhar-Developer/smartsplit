import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import db from './db.js';
import authRoutes from './routes/authRoutes.js';
import apiRoutes from './routes/apiRoutes.js';
import { ensureFriendSchema } from './utils/ensureFriendSchema.js';
import { ensureGroupSchema } from './utils/ensureGroupSchema.js';

dotenv.config();

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

const app = express();
const port = process.env.PORT || 3001;

// Security Middlewares
app.use(helmet());
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests
});
app.use(limiter);

app.use(cors());
app.use(express.json());

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

// Other API Endpoints

// 1. Dashboard Stats
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    // In a real app we would compute this per user. 
    // Here we return mock-like structural data fetched/joined from DB.
    const [rows] = await db.query(`
      SELECT 
        SUM(CASE WHEN type = 'balance' THEN amount ELSE 0 END) as total_balance,
        SUM(CASE WHEN type = 'owe' THEN amount ELSE 0 END) as total_owe,
        SUM(CASE WHEN type = 'owed' THEN amount ELSE 0 END) as total_owed
      FROM user_stats 
      WHERE user_id = 1
    `);
    
    const stats = rows[0] || { total_balance: 0, total_owe: 0, total_owed: 0 };
    res.json({
      balance: stats.total_balance,
      owe: stats.total_owe,
      owed: stats.total_owed
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error fetching stats' });
  }
});

// 2. Expenses (History)
app.get('/api/history', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT e.*, g.name as group_name
      FROM expenses e
      LEFT JOIN \`groups\` g ON e.group_id = g.id
      ORDER BY e.date DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error fetching history' });
  }
});

const startServer = async () => {
  try {
    await ensureFriendSchema();
    await ensureGroupSchema();
  } catch (error) {
    console.error('[DB] Schema setup failed:', error.message);
  }

  app.listen(port, () => {
    console.log(`Backend server running on http://localhost:${port}`);
  });
};

startServer();
