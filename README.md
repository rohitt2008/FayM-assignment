# User Payout Management System

A Node.js backend application designed to handle affiliate sales, advance payouts, reconciliation, and withdrawal restrictions.

## Project Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```
2. **Start the Server:**
   ```bash
   npm start
   ```
   *(Or run `node src/index.js`)*

3. **Run Tests (E2E simulation):**
   Ensure the server is running on port 3000, then execute:
   ```bash
   ./test.sh
   ```

## Low-Level Design (LLD) & Architecture

This project is structured using the **MVC (Model-View-Controller) pattern** with an additional **Service Layer** for business logic separation.

*   **`src/database.js`**: Handles SQLite connection and automatic schema initialization.
*   **`src/models/` (Data Access Layer)**: Contains static classes (`UserModel`, `SaleModel`, `WithdrawalModel`) that act as DAOs (Data Access Objects). They abstract raw SQL queries away from the business logic.
*   **`src/services/` (Business Logic Layer)**: Contains `PayoutService` and `WithdrawalService`. This is where the core logic resides (e.g., calculating 10% advance, reconciling approved/rejected sales, checking 24-hr withdrawal limits).
*   **`src/index.js` (Controller/Routing)**: Express.js setup. Maps HTTP requests to the appropriate Service methods.

### Database Schema (SQLite)

We opted for a relational database (SQLite for local/in-memory ease, mimicking PostgreSQL/MySQL) as the requirements clearly show relational dependencies between Users, Sales, and Withdrawals.

1.  **`users` Table:**
    *   `id` (PK), `name`
    *   `withdrawable_balance` (Real): Single source of truth for user funds.
    *   `last_withdrawal_time` (DateTime): Used to enforce the 24-hr withdrawal limit.
2.  **`sales` Table:**
    *   `id` (PK), `user_id` (FK)
    *   `status`: 'pending', 'approved', 'rejected'
    *   `earning`, `advance_paid`
    *   `reconciled` (Boolean): Ensures a sale is only reconciled once.
3.  **`withdrawals` Table:**
    *   `id` (PK), `user_id` (FK), `amount`
    *   `status`: 'initiated', 'completed', 'failed', 'rejected', 'cancelled'

### Handling Edge Cases & Business Rules

1.  **Advance Payout Idempotency**: The `advance_paid` column in `sales` and the `reconciled` flag ensure that if the advance payout job runs multiple times, a sale only ever receives the advance once. The query specifically filters for `advance_paid = 0`.
2.  **Negative Balance on Rejected Sales**: If a user is given an advance (e.g. ₹5 on a ₹50 sale) and withdraws it, but the sale is later rejected, the system subtracts ₹5 from their `withdrawable_balance`. This can lead to a negative balance, which is semantically correct (the user owes the system). Future approved sales will naturally offset this debt before they can withdraw again.
3.  **24-Hour Withdrawal Restriction**: Before initiating a withdrawal, `WithdrawalService` checks the `last_withdrawal_time`. If the time difference is less than 24 hours, the request is rejected.
4.  **Failed Payout Recovery**: A webhook endpoint (`/api/webhooks/payouts`) simulates receiving a failure notice from a payment gateway. If a withdrawal fails or is cancelled, the amount is credited back to `withdrawable_balance`, and the `last_withdrawal_time` is cleared, allowing the user to retry immediately without waiting another 24 hours.

## Trade-offs & Design Decisions

*   **Direct Balance Updates vs. Ledger System:** In this implementation, the `withdrawable_balance` is updated directly. In a real-world financial system, a **Ledger/Transaction log** append-only table would be preferable. Every adjustment (advance, reconciliation, withdrawal) would write a row to the ledger, and the user's balance would be a materialized view of the sum of those transactions. We opted for direct updates for simplicity as per standard intern assignment expectations, but it's important to acknowledge.
*   **In-Memory SQLite:** We used SQLite to make the project self-contained and easy to review without needing Docker or a local Postgres instance.
*   **UUIDs for IDs:** Using UUIDs instead of auto-incrementing integers prevents ID enumeration vulnerabilities and makes distributed database migrations easier in the future.
