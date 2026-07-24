#!/bin/bash

# A simple script to test the end-to-end flow using curl.
# Requires the server to be running on port 3000.

BASE_URL="http://localhost:3000/api"

echo "==============================================="
echo "1. Checking initial user (user_1) balance..."
curl -s $BASE_URL/users/user_1 | jq .

echo -e "\n==============================================="
echo "2. Ingesting 2 Pending Sales (Earning: 40 each)"
SALE_1=$(curl -s -X POST $BASE_URL/sales -H "Content-Type: application/json" -d '{"userId": "user_1", "brand": "brand_1", "earning": 40}' | jq -r .sale.id)
SALE_2=$(curl -s -X POST $BASE_URL/sales -H "Content-Type: application/json" -d '{"userId": "user_1", "brand": "brand_1", "earning": 40}' | jq -r .sale.id)
echo "Sale 1 ID: $SALE_1"
echo "Sale 2 ID: $SALE_2"

echo -e "\n==============================================="
echo "3. Running Advance Payout Job (10% of 40 + 40 = 8)"
curl -s -X POST $BASE_URL/jobs/advance-payouts | jq .

echo -e "\n==============================================="
echo "4. Checking user balance (Should be 8)"
curl -s $BASE_URL/users/user_1 | jq .

echo -e "\n==============================================="
echo "5. Reconciling Sales: Sale 1 -> Approved, Sale 2 -> Rejected"
curl -s -X POST $BASE_URL/sales/reconcile -H "Content-Type: application/json" -d "{\"saleId\": \"$SALE_1\", \"status\": \"approved\"}" | jq .
curl -s -X POST $BASE_URL/sales/reconcile -H "Content-Type: application/json" -d "{\"saleId\": \"$SALE_2\", \"status\": \"rejected\"}" | jq .

echo -e "\n==============================================="
echo "6. Checking final user balance (Advance(8) + Sale1Remaining(36) - Sale2Adjustment(4) = 40)"
curl -s $BASE_URL/users/user_1 | jq .

echo -e "\n==============================================="
echo "7. Initiating Withdrawal of 10"
WITHDRAWAL_1=$(curl -s -X POST $BASE_URL/withdrawals -H "Content-Type: application/json" -d '{"userId": "user_1", "amount": 10}' | jq -r .withdrawal.id)
echo "Withdrawal 1 ID: $WITHDRAWAL_1"

echo -e "\n==============================================="
echo "8. Checking user balance (Should be 30)"
curl -s $BASE_URL/users/user_1 | jq .

echo -e "\n==============================================="
echo "9. Attempting a second withdrawal immediately (Should fail due to 24h limit)"
curl -s -X POST $BASE_URL/withdrawals -H "Content-Type: application/json" -d '{"userId": "user_1", "amount": 5}' | jq .

echo -e "\n==============================================="
echo "10. Simulating Failed Withdrawal 1 via Webhook"
curl -s -X POST $BASE_URL/webhooks/payouts -H "Content-Type: application/json" -d "{\"withdrawalId\": \"$WITHDRAWAL_1\", \"status\": \"failed\"}" | jq .

echo -e "\n==============================================="
echo "11. Checking user balance (Should be back to 40, 10 refunded)"
curl -s $BASE_URL/users/user_1 | jq .

echo -e "\n==============================================="
echo "12. Attempting second withdrawal again (Should pass now since last failed clears timestamp)"
curl -s -X POST $BASE_URL/withdrawals -H "Content-Type: application/json" -d '{"userId": "user_1", "amount": 15}' | jq .

echo -e "\n==============================================="
echo "13. Final User State (Balance should be 25)"
curl -s $BASE_URL/users/user_1 | jq .
