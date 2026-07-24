const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');

let dbPromise;

async function initDb() {
  if (!dbPromise) {
    dbPromise = open({
      filename: './payouts.db',
      driver: sqlite3.Database
    }).then(async (db) => {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT,
          withdrawable_balance REAL DEFAULT 0,
          last_withdrawal_time DATETIME
        );

        CREATE TABLE IF NOT EXISTS sales (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          brand TEXT,
          status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
          earning REAL,
          advance_paid REAL DEFAULT 0,
          reconciled BOOLEAN DEFAULT 0,
          FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS withdrawals (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          amount REAL,
          status TEXT CHECK(status IN ('initiated', 'completed', 'failed', 'rejected', 'cancelled')) DEFAULT 'initiated',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        );
      `);

      // Insert some seed data for demonstration purposes
      const userCount = await db.get(`SELECT COUNT(*) as count FROM users`);
      if (userCount.count === 0) {
        await db.run(`INSERT INTO users (id, name, withdrawable_balance) VALUES ('user_1', 'John Doe', 0)`);
        await db.run(`INSERT INTO users (id, name, withdrawable_balance) VALUES ('user_2', 'Jane Smith', 0)`);
      }

      return db;
    });
  }
  return dbPromise;
}

module.exports = { initDb };
