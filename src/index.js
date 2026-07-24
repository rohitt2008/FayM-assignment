const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { initDb } = require('./database');

const UserModel = require('./models/user.model');
const SaleModel = require('./models/sale.model');
const WithdrawalModel = require('./models/withdrawal.model');
const PayoutService = require('./services/payout.service');
const WithdrawalService = require('./services/withdrawal.service');

const app = express();
app.use(express.json());

// Init database on startup
initDb().then(() => console.log('Database initialized.'));

// -----------------------------------------------------
// SALES ENDPOINTS
// -----------------------------------------------------

// 1. Ingest a new sale
app.post('/api/sales', async (req, res) => {
  try {
    const { userId, brand, earning } = req.body;
    if (!userId || !brand || earning === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const newSale = {
      id: uuidv4(),
      userId,
      brand,
      earning
    };

    const sale = await SaleModel.create(newSale);
    res.status(201).json({ message: 'Sale ingested successfully', sale });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Reconcile a sale (Admin)
app.post('/api/sales/reconcile', async (req, res) => {
  try {
    const { saleId, status } = req.body;
    const result = await PayoutService.reconcileSale(saleId, status);
    res.json({ message: 'Sale reconciled', result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------
// PAYOUT / WITHDRAWAL ENDPOINTS
// -----------------------------------------------------

// 3. Trigger Advance Payouts Job
// In a real system, this would be a cron job. Here, it's triggered via API for testing.
app.post('/api/jobs/advance-payouts', async (req, res) => {
  try {
    const processed = await PayoutService.processAdvancePayouts();
    res.json({ message: 'Advance payouts processed', processed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. User requests a withdrawal
app.post('/api/withdrawals', async (req, res) => {
  try {
    const { userId, amount } = req.body;
    const withdrawal = await WithdrawalService.initiateWithdrawal(userId, amount);
    res.status(201).json({ message: 'Withdrawal initiated', withdrawal });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Payout Provider Webhook (Simulate failed payouts)
app.post('/api/webhooks/payouts', async (req, res) => {
  try {
    const { withdrawalId, status } = req.body;
    const result = await WithdrawalService.handlePayoutWebhook(withdrawalId, status);
    res.json({ message: 'Webhook processed', result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// -----------------------------------------------------
// UTILITY ENDPOINTS (for demonstration/testing)
// -----------------------------------------------------
app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
