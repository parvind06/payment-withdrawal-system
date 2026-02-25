# Fintech Payment System Architecture

This project implements a highly secure, production-grade withdrawal and wallet system designed precisely to handle extreme concurrency, imitating the safeguards seen in processors like Google Pay and Paytm.

## 1. Concurrency Handling & Data Integrity

Building a financial ledger demands strictly avoiding **Negative Balances**, **Double Spending**, and **Lost Updates**. Our system uses a three-layer approach to solve this:

### A. Optimistic Concurrency Control (OCC)
The `Wallet` model strictly enables `optimisticConcurrency: true`. Mongoose leverages the internal `__v` (versionKey) variable behind the scenes.
- If two concurrent requests fetch the same Wallet document (e.g. `Balance: 1000, version: 1`), and both attempt to deduct 500 concurrently, the first request matches `{ _id: ..., __v: 1 }` and updates the balance to 500, setting `__v: 2`.
- The second concurrent request attempts to match `{ _id: ..., __v: 1 }`, but realizes it no longer exists. Mongoose immediately throws a `VersionError`, thereby absolutely preventing lost updates where the second request blindly overrides the first request's deduction.

### B. MongoDB Transactions & Retries 
Every logical financial transfer utilizes a **MongoDB Client Session Transaction**. 
If a transaction aborts (due to a VersionError, WriteConflict, or replication lag), an explicit `withTransaction()` utility catches the `TransientTransactionError` and utilizes **Exponential Backoff** to safely retry the transaction up to 3 times without failing the user's initial network request immediately.

### C. Database-Level Lock via `$gte`
Rather than reading the balance into Node.js space, calculating `balance - amount`, and saving it, we harness MongoDB's atomic modifier `$inc`. Specifically:
```typescript
Wallet.findOneAndUpdate(
  { userId, balance: { $gte: amount } }, // Atomic constraint
  { $inc: { balance: -amount } }
)
```
This guarantees at the lowest database B-Tree level that if the balance drops below the amount in the exact microsecond before the write lock is acquired, the update will return `null` and safely fail.

## 2. Idempotency

When dealing with intermittent network connections, users will frequently click the "Withdraw" button multiple times, or background scripts might retry timed-out requests.
- The user's client must generate a UUID `Idempotency-Key` and attach it to the header of the `POST /withdrawals` request.
- First, the Service layer checks if the key exists to return early.
- Second, **to protect against two identical requests arriving precisely at the same millisecond and bypassing the service layer read**, the `idempotencyKey` field possesses a MongoDB `unique: true` index. 
- Only one write will ever succeed; the other will hard-fail with a `MongoServerError: E11000 duplicate key error`. No two withdrawals can ever be generated with the same key.

## 3. Security

In addition to CORS, Helmet, Rate Limiting, and MongoDB Sanitization:
- **HMAC Signatures**: This protects against Replay Attacks and Man-in-the-Middle Payload Tampering. Clients must HMAC SHA-256 sign their stringified `body` payloads using a pre-exchanged Secret matching `x-signature`.
- **Strict State Transitions**: Workers picking up "pending" transactions strictly lock the row via `{ _id: id, status: 'pending' }` when updating to "processing", eliminating race conditions where multiple scaled workers might redundantly refund or approve the exact same withdrawal.

### 4. test

```bash
# Run all tests
npm run test

# Run with coverage
npm run test:coverage
```