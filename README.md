<div align="center">
  
# 💰 User Payout Management System

**A robust, scalable backend system designed to handle affiliate sales, advance payouts, reconciliation logic, and complex withdrawal restrictions.**

[![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3.x-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![MVC Architecture](https://img.shields.io/badge/Architecture-MVC%20%2B%20Services-blueviolet?style=for-the-badge)]()

</div>

---

## 📑 Table of Contents
- [Overview](#-overview)
- [System Architecture (LLD)](#-system-architecture-lld)
- [Database Schema](#-database-schema)
- [Quick Start](#-quick-start)
- [API Endpoints](#-api-endpoints)
- [Business Rules & Edge Cases](#-business-rules--edge-cases)
- [Design Decisions & Trade-offs](#-design-decisions--trade-offs)

---

## 🚀 Overview

This project was built to fulfill the **SDE Intern Assignment**. It provides a fully functional backend API that manages user balances based on affiliate sales. It automatically provisions 10% advance payouts for pending sales, processes reconciliations (approvals/rejections), enforces 24-hour withdrawal limits, and gracefully recovers failed payouts via webhooks.

---

## 🏗 System Architecture (LLD)

The application is structured using a strict separation of concerns, heavily inspired by the **Service-Oriented MVC pattern**.

```mermaid
graph TD
    Client([Client / Admin]) -->|HTTP Requests| Router[Express Router]
    Router --> Controllers[API Controllers]
    Controllers --> Services[Business Logic Services]
    
    subgraph Core Business Logic
        Services --> PayoutService[Payout Service]
        Services --> WithdrawalService[Withdrawal Service]
    end
    
    PayoutService --> Models[Data Access Models]
    WithdrawalService --> Models
    
    subgraph Data Access Layer
        Models --> UserModel[User Model]
        Models --> SaleModel[Sale Model]
        Models --> WithdrawalModel[Withdrawal Model]
    end
    
    UserModel --> DB[(SQLite Database)]
    SaleModel --> DB
    WithdrawalModel --> DB
```

*   **`database.js`**: Bootstraps the SQLite connection and handles automatic schema provisioning.
*   **Models**: Acts as DAOs (Data Access Objects). They abstract raw SQL queries, ensuring the business logic never deals with raw database syntax.
*   **Services**: The heart of the application. Services handle complex business rules, ensuring controllers remain lightweight.

---

## 🗄 Database Schema

The system relies on a relational schema with strictly enforced constraints and foreign keys.

| Table | Primary Key | Key Columns | Relationships |
| :--- | :--- | :--- | :--- |
| **`users`** | `id` (UUID) | `withdrawable_balance`, `last_withdrawal_time` | Parent |
| **`sales`** | `id` (UUID) | `status`, `earning`, `advance_paid`, `reconciled` | FK `user_id` -> `users.id` |
| **`withdrawals`** | `id` (UUID) | `amount`, `status`, `created_at` | FK `user_id` -> `users.id` |

---

## ⚙️ Quick Start

This project was designed for **Zero-Friction Review**. You do not need to install Docker, PostgreSQL, or MySQL. The SQLite database provisions itself entirely in-memory/locally on startup!

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server
```bash
npm start
```
*(The server will boot on port 3000 and instantly generate `payouts.db`)*

### 3. Run the Automated End-to-End Test
I have included a bash script that simulates the entire lifecycle of the system using `curl`.
```bash
# Ensure the server is running in another terminal first!
./test.sh
```

---

## 🔌 API Endpoints

Here is a quick reference to the available endpoints. All requests expect and return `application/json`.

| Method | Endpoint | Description | Payload Example |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/sales` | Ingest a new affiliate sale | `{"userId": "123", "brand": "BrandX", "earning": 50}` |
| `POST` | `/api/jobs/advance-payouts` | Triggers the 10% advance job | *(None)* |
| `POST` | `/api/sales/reconcile` | Reconciles a sale status | `{"saleId": "abc", "status": "approved"}` |
| `POST` | `/api/withdrawals` | User requests a withdrawal | `{"userId": "123", "amount": 10}` |
| `POST` | `/api/webhooks/payouts` | Recovery webhook for failed payouts | `{"withdrawalId": "xyz", "status": "failed"}` |

---

## 🛡 Business Rules & Edge Cases

This system was explicitly engineered to handle the complex edge cases outlined in the assignment requirements:

1. **Idempotency in Advance Payouts:** 
   The payout job uses strict querying (`advance_paid = 0`) combined with the `reconciled` flag. Even if the background job triggers 100 times concurrently, a sale will only ever receive its 10% advance **once**.
2. **Negative Balances (Graceful Degradation):** 
   If a user withdraws their 10% advance, and the sale is later `rejected`, the system deducts the advance from their account. This is allowed to result in a negative `withdrawable_balance`, representing a debt. Future approved sales will naturally offset this debt before they can withdraw again.
3. **Strict 24-Hour Withdrawal Limits:** 
   The system calculates the exact millisecond difference from the user's `last_withdrawal_time`. Attempts to bypass this limit are caught and rejected by the `WithdrawalService`.
4. **Resilient Failed Payout Recovery:** 
   If a webhook fires indicating a payout failed at the gateway, the system automatically credits the funds back to the user's balance and **clears the 24-hour limit**, allowing them to retry their withdrawal immediately.

---

## ⚖️ Design Decisions & Trade-offs

* **SQLite vs. PostgreSQL/MySQL:** 
  For a take-home assignment, minimizing friction for the reviewer is paramount. SQLite perfectly demonstrates an understanding of relational design, foreign keys, and SQL querying without forcing the reviewer to spin up a Docker container or configure local databases. In a high-traffic production environment, this would naturally be swapped for PostgreSQL.
* **Direct Balance Updates vs. Ledger System:** 
  Currently, `withdrawable_balance` is mutated directly via `UPDATE` queries. While sufficient for this scope, a real-world financial system would utilize an **Append-Only Ledger**. Every adjustment would write a row to a ledger table, and the user's current balance would be a materialized view of the sum of those transactions, providing an immutable audit trail.
* **UUIDs for Primary Keys:** 
  Instead of auto-incrementing integers, UUIDs (`v4`) were used across all tables to prevent ID enumeration vulnerabilities and to prepare the schema for potential future database sharding.

---
<div align="center">
  <i>Built with passion by Rohit.</i>
</div>
