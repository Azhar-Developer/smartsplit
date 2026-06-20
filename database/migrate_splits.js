import mysql from 'mysql2/promise';

async function migrate() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'splitsmart',
      multipleStatements: true
    });

    console.log('Running migrations...');
    
    await connection.query(`
      ALTER TABLE expenses 
      ADD COLUMN IF NOT EXISTS split_type VARCHAR(50) DEFAULT 'equal',
      ADD COLUMN IF NOT EXISTS notes TEXT NULL;
    `);

    // In expense_splits, we need to change amount_owed to split_amount, 
    // but if it already exists, CHANGE COLUMN will work
    const [columns] = await connection.query("SHOW COLUMNS FROM expense_splits LIKE 'amount_owed'");
    if (columns.length > 0) {
      await connection.query(`
        ALTER TABLE expense_splits 
        CHANGE COLUMN amount_owed split_amount DECIMAL(10, 2) NOT NULL;
      `);
    }

    await connection.query(`
      ALTER TABLE expense_splits 
      ADD COLUMN IF NOT EXISTS split_percentage DECIMAL(5, 2) NULL,
      ADD COLUMN IF NOT EXISTS balance_status VARCHAR(50) DEFAULT 'pending';
    `);

    console.log('Migration completed perfectly!');
    await connection.end();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate().catch(console.error);
