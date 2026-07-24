const { initDb } = require('../database');

class UserModel {
  static async findById(id) {
    const db = await initDb();
    return await db.get('SELECT * FROM users WHERE id = ?', id);
  }

  static async updateBalance(id, amountChange) {
    const db = await initDb();
    return await db.run(
      'UPDATE users SET withdrawable_balance = withdrawable_balance + ? WHERE id = ?',
      [amountChange, id]
    );
  }

  static async updateLastWithdrawalTime(id, time) {
    const db = await initDb();
    return await db.run(
      'UPDATE users SET last_withdrawal_time = ? WHERE id = ?',
      [time, id]
    );
  }
}

module.exports = UserModel;
