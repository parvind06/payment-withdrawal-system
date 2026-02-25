# Payment System API Reference

This document outlines the API endpoints required for the payment and wallet system. The system implements a robust architecture utilizing MongoDB transactions for atomic actions, background workers for payment processing delays, and `express-validator` for request validation.

## Base URL
Prefix: `/api`

### Authentication Header
Most routes require a Bearer token:
`Authorization: Bearer <token>`

---

## 1. Wallet APIs

### Create Wallet
* **Endpoint:** `POST /api/wallet/create`
* **Visibility:** Authenticated User
* **Description:** Creates a wallet for the authenticated user.
* **Response:**
```json
{
  "status": "success",
  "data": {
    "balance": "0",
    "currency": "INR",
    "updatedAt": "2026-02-25T..."
  }
}
```

### Get My Wallet
* **Endpoint:** `GET /api/wallet/me`
* **Visibility:** Authenticated User
* **Description:** Retrieves the user's wallet. Automatically creates one if it doesn't exist yet.
* **Response:**
```json
{
  "status": "success",
  "data": {
    "balance": "0",
    "currency": "INR",
    "updatedAt": "2026-02-25T..."
  }
}
```

### Fund Wallet (Testing Support)
* **Endpoint:** `POST /api/wallet/fund`
* **Visibility:** Authenticated User
* **Description:** Endpoint used strictly for testing. Safely adds funds to the wallet via a MongoDB transaction avoiding duplicates. 
* **Body:**
```json
{
  "amount": 5000
}
```
* **Response:**
```json
{
  "status": "success",
  "data": {
    "balance": "5000",
    "currency": "INR",
    "updatedAt": "2026-02-25T..."
  }
}
```

---

## 2. Withdrawal APIs

### Create Withdrawal Request
* **Endpoint:** `POST /api/withdrawals`
* **Visibility:** Authenticated User
* **Headers Requirements:** 
`Idempotency-Key` (UUID) must be present globally.
* **Description:** Deducts balance securely via conditional `$gte` queries wrapped inside a MongoDB transaction. Triggers a background job process on commit. Assures users cannot spawn duplicate requests when sending the exact same ID.
* **Body:**
```json
{
  "amount": 1000,
  "destination": "bank-account-xyz"
}
```
* **Response:**
```json
{
  "status": "success",
  "data": {
    "userId": "69...",
    "amount": { "$numberDecimal": "1000" },
    "destination": "bank-account-xyz",
    "idempotencyKey": "a823e...",
    "status": "pending",
    "_id": "69...",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

### Get My Withdrawals
* **Endpoint:** `GET /api/withdrawals/my`
* **Visibility:** Authenticated User
* **Description:** Returns the list of all historic withdrawal records ordered from newest to oldest.

### Get Withdrawal By ID
* **Endpoint:** `GET /api/withdrawals/:id`
* **Visibility:** Authenticated User
* **Description:** Retrieve real-time information and status mapping (`pending`, `processing`, `success`, `failed`).

---

## 3. Transaction Log APIs

### Get My Transaction Logs
* **Endpoint:** `GET /api/transactions/my`
* **Visibility:** Authenticated User
* **Description:** Returns the audit trail of wallet increments/decrements. Logs record `beforeBalance` and `afterBalance` snapshots. The list encompasses withdrawals, funds, and wallet refunds resulting from `failed` payment gateway requests via the background worker.

---

## 4. Admin API

### Seed Wallet 
* **Endpoint:** `POST /api/admin/seed-wallet`
* **Description:** Test-specific endpoint enabling the funding of specific user wallets externally.
* **Body:**
```json
{
  "userId": "699...",
  "amount": 10000
}
```
