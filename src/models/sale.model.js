const { initDb } = require('../database');

class SaleModel {
  static async create(sale) {
    const db = await initDb();
    const { id, userId, brand, earning } = sale;
    await db.run(
      'INSERT INTO sales (id, user_id, brand, earning, status) VALUES (?, ?, ?, ?, ?)',
      [id, userId, brand, earning, 'pending']
    );
    return this.findById(id);
  }

  static async findById(id) {
    const db = await initDb();
    return await db.get('SELECT * FROM sales WHERE id = ?', id);
  }

  static async getPendingEligibleForAdvance() {
    const db = await initDb();
    return await db.all(
      "SELECT * FROM sales WHERE status = 'pending' AND advance_paid = 0"
    );
  }

  static async updateAdvancePaid(id, amount) {
    const db = await initDb();
    return await db.run(
      'UPDATE sales SET advance_paid = ? WHERE id = ?',
      [amount, id]
    );
  }

  static async updateStatusAndReconciled(id, status, reconciled) {
    const db = await initDb();
    return await db.run(
      'UPDATE sales SET status = ?, reconciled = ? WHERE id = ?',
      [status, reconciled ? 1 : 0, id]
    );
  }
}

module.exports = SaleModel;
