import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db.js';

export const generateInsights = async (req, res) => {
  try {
    const { group_id } = req.params;

    const [expenses] = await pool.query(`
      SELECT description, amount, category, date 
      FROM expenses WHERE group_id = ? ORDER BY date DESC LIMIT 30
    `, [group_id]);

    if (!expenses.length) {
      return res.json({ insight: "Not enough recent data to generate an intelligent insight." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({ insight: "Configure your GEMINI_API_KEY in the .env file to enable intelligent AI tracking." });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `Analyze these recent expenses and provide exactly ONE short, engaging sentence explaining a localized Indian spending insight or potential saving opportunity using Rupee (₹) format loosely: ${JSON.stringify(expenses)}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    
    res.json({ insight: response.text().trim() });
  } catch (error) {
    console.error("AI Generation Error", error);
    res.status(500).json({ error: 'Failed to generate AI insights' });
  }
};
