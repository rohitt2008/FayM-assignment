const { v4: uuidv4 } = require('uuid');
const WithdrawalModel = require('../models/withdrawal.model');
const UserModel = require('../models/user.model');

class WithdrawalService {
  /**
   * Initiate a withdrawal.
   * Checks 24-hour limit and sufficient balance.
   */
  static async initiateWithdrawal(userId, amount) {
    if (amount <= 0) throw new Error('Amount must be greater than zero.');

    const user = await UserModel.findById(userId);
    if (!user) throw new Error('User not found.');

    if (user.withdrawable_balance < amount) {
      throw new Error('Insufficient withdrawable balance.');
    }

    // Check 24-hour rule
    if (user.last_withdrawal_time) {
      const lastWithdrawal = new Date(user.last_withdrawal_time).getTime();
      const now = new Date().getTime();
      const diffHours = (now - lastWithdrawal) / (1000 * 60 * 60);

      if (diffHours < 24) {
        throw new Error('You can only make one withdrawal every 24 hours.');
      }
    }

    const withdrawalId = uuidv4();
    const nowIso = new Date().toISOString();

    // 1. Create the withdrawal record
    const withdrawal = await WithdrawalModel.create({
      id: withdrawalId,
      userId,
      amount
    });

    // 2. Deduct from balance
    await UserModel.updateBalance(userId, -amount);

    // 3. Update last_withdrawal_time
    await UserModel.updateLastWithdrawalTime(userId, nowIso);

    return withdrawal;
  }

  /**
   * Handle webhook from payout provider for failed/rejected/cancelled payouts.
   */
  static async handlePayoutWebhook(withdrawalId, status) {
    const validStatuses = ['completed', 'failed', 'rejected', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw new Error('Invalid withdrawal status.');
    }

    const withdrawal = await WithdrawalModel.findById(withdrawalId);
    if (!withdrawal) {
      throw new Error('Withdrawal not found.');
    }

    if (withdrawal.status !== 'initiated') {
      throw new Error('Withdrawal is already finalized.');
    }

    // 1. Update withdrawal status
    await WithdrawalModel.updateStatus(withdrawalId, status);

    // 2. If failed, credit back to user
    if (['failed', 'rejected', 'cancelled'].includes(status)) {
      await UserModel.updateBalance(withdrawal.user_id, withdrawal.amount);
      // Optional: Clear last_withdrawal_time? Assignment says:
      // "Allow the user to initiate another withdrawal for that amount."
      // So yes, we should probably allow them to withdraw immediately.
      // But maybe the simplest way is to just let them, or reset the time.
      // Resetting the time to allow retry:
      // In a real system we'd track specific failed withdrawals and maybe not clear the timestamp, 
      // but for simplicity we will reset it to allow immediate retry if it failed.
      await UserModel.updateLastWithdrawalTime(withdrawal.user_id, null);
    }

    return { withdrawalId, status, amountCreditedBack: ['failed', 'rejected', 'cancelled'].includes(status) ? withdrawal.amount : 0 };
  }
}

module.exports = WithdrawalService;
