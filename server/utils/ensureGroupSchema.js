import db from '../db.js';

const columnExists = async (table, column) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].count > 0;
};

export const ensureGroupSchema = async () => {
  const groupCols = [
    ['category', "VARCHAR(50) DEFAULT 'Friends'"],
    ['group_image', 'TEXT NULL'],
    ['currency', "VARCHAR(10) DEFAULT 'INR'"],
  ];

  for (const [col, def] of groupCols) {
    if (!(await columnExists('groups', col))) {
      await db.query(`ALTER TABLE \`groups\` ADD COLUMN ${col} ${def}`);
      console.log(`[DB] Added groups.${col}`);
    }
  }

  if (!(await columnExists('group_members', 'role'))) {
    await db.query(
      "ALTER TABLE group_members ADD COLUMN role ENUM('admin','member') NOT NULL DEFAULT 'member' AFTER user_id"
    );
    await db.query(
      `UPDATE group_members gm
       JOIN \`groups\` g ON g.id = gm.group_id
       SET gm.role = 'admin'
       WHERE gm.user_id = g.created_by`
    );
    console.log('[DB] Added group_members.role');
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS group_budgets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL UNIQUE,
      total_budget DECIMAL(12, 2) NOT NULL DEFAULT 0,
      updated_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS group_invites (
      id INT AUTO_INCREMENT PRIMARY KEY,
      group_id INT NOT NULL,
      inviter_id INT NOT NULL,
      invitee_id INT NOT NULL,
      status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_group_invitee (group_id, invitee_id),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (inviter_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (invitee_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_invitee_status (invitee_id, status)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS group_notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      group_id INT NULL,
      invite_id INT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      metadata JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (invite_id) REFERENCES group_invites(id) ON DELETE SET NULL,
      INDEX idx_user_unread (user_id, is_read),
      INDEX idx_user_created (user_id, created_at)
    )
  `);

  const [groupsWithoutBudget] = await db.query(`
    SELECT g.id FROM \`groups\` g
    LEFT JOIN group_budgets gb ON gb.group_id = g.id
    WHERE gb.id IS NULL
  `);
  for (const row of groupsWithoutBudget) {
    await db.query('INSERT INTO group_budgets (group_id, total_budget) VALUES (?, 0)', [row.id]);
  }
};
