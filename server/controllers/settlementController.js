import pool from '../db.js';

export const calculateBalances = async (req, res) => {
  try {
    const { group_id } = req.params;
    
    // Fetch payments resolving total sums uniquely across members
    const [paidData] = await pool.query(`
      SELECT paid_by as user_id, SUM(amount) as total_paid
      FROM expenses WHERE group_id = ? GROUP BY paid_by
    `, [group_id]);

    const [owedData] = await pool.query(`
      SELECT es.user_id, SUM(es.split_amount) as total_owed
      FROM expense_splits es
      JOIN expenses e ON e.id = es.expense_id
      WHERE e.group_id = ? GROUP BY es.user_id
    `, [group_id]);
    
    const balances = {};
    paidData.forEach(row => {
      balances[row.user_id] = (balances[row.user_id] || 0) + Number(row.total_paid);
    });
    owedData.forEach(row => {
      balances[row.user_id] = (balances[row.user_id] || 0) - Number(row.total_owed);
    });
    
    let debtors = [];
    let creditors = [];
    
    for (const [userId, balance] of Object.entries(balances)) {
      if (balance < -0.01) debtors.push({ user_id: Number(userId), amount: Math.abs(balance) });
      else if (balance > 0.01) creditors.push({ user_id: Number(userId), amount: balance });
    }
    
    // Greedy simplification algorithm reducing complex transaction matrices natively
    let settlements = [];
    let i = 0;
    let j = 0;
    
    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const limit = Math.min(debtor.amount, creditor.amount);
      
      debtor.amount -= limit;
      creditor.amount -= limit;
      
      settlements.push({
        payer_id: debtor.user_id,
        payee_id: creditor.user_id,
        amount: Number(limit).toFixed(2),
      });
      
      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }
    
    // Resolve user identifiers sequentially avoiding joins directly in code bounds
    const [users] = await pool.query('SELECT id, full_name, profile_picture FROM users');
    const userMap = {};
    users.forEach(u => userMap[u.id] = u);
    
    settlements = settlements.map(s => ({
      ...s,
      payer_name: userMap[s.payer_id]?.full_name,
      payee_name: userMap[s.payee_id]?.full_name,
      payer_pic: userMap[s.payer_id]?.profile_picture,
      payee_pic: userMap[s.payee_id]?.profile_picture
    }));
    
    res.json(settlements);
  } catch (error) {
    res.status(500).json({ error: 'Computational failure balancing debts' });
  }
};
