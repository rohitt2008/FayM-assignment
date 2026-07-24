const { initDb } = require('../database');

class WithdrawalModel {
  static async create(withdrawal) {
    const db = await initDb();
    const { id, userId, amount } = withdrawal;
    await db.run(
      'INSERT INTO withdrawals (id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [id, userId, amount, 'initiated']
    );
    return this.findById(id);
  }

  static async findById(id) {
    const db = await initDb();
    return await db.get('SELECT * FROM withdrawals WHERE id = ?', id);
  }

  static async updateStatus(id, status) {
    const db = await initDb();
    return await db.run(
      'UPDATE withdrawals SET status = ? WHERE id = ?',
      [status, id]
    );
  }
}

module.exports = WithdrawalModel;
