const SaleModel = require('../models/sale.model');
const UserModel = require('../models/user.model');

class PayoutService {
  /**
   * Job: Calculate and transfer advance payouts for all eligible pending sales.
   * 10% of earning.
   */
  static async processAdvancePayouts() {
    const eligibleSales = await SaleModel.getPendingEligibleForAdvance();
    const processed = [];

    for (const sale of eligibleSales) {
      // 10% of earnings
      const advanceAmount = Number((sale.earning * 0.10).toFixed(2));

      // 1. Update the sale's advance_paid
      await SaleModel.updateAdvancePaid(sale.id, advanceAmount);
      
      // 2. Credit the user's withdrawable balance
      await UserModel.updateBalance(sale.user_id, advanceAmount);

      processed.push({ saleId: sale.id, advanceAmount });
    }

    return processed;
  }

  /**
   * Reconcile a sale (admin updates to approved or rejected)
   */
  static async reconcileSale(saleId, status) {
    if (!['approved', 'rejected'].includes(status)) {
      throw new Error('Invalid status. Must be approved or rejected.');
    }

    const sale = await SaleModel.findById(saleId);
    if (!sale) {
      throw new Error('Sale not found.');
    }

    if (sale.reconciled) {
      throw new Error('Sale is already reconciled.');
    }

    let finalAdjustment = 0;

    if (status === 'approved') {
      // Final payout calculation
      // Case 1: Approved Sale. Remaining = Earning - Advance
      finalAdjustment = Number((sale.earning - sale.advance_paid).toFixed(2));
    } else if (status === 'rejected') {
      // Case 2: Rejected Sale. 
      // User already received advance, so adjust it negatively.
      finalAdjustment = -Number(sale.advance_paid.toFixed(2));
    }

    // 1. Update sale status and set reconciled = true
    await SaleModel.updateStatusAndReconciled(saleId, status, true);

    // 2. Adjust user's withdrawable balance
    if (finalAdjustment !== 0) {
      await UserModel.updateBalance(sale.user_id, finalAdjustment);
    }

    return { saleId, status, finalAdjustment };
  }
}

module.exports = PayoutService;
