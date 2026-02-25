# Fintech Withdrawal System API

## Overview
Backend-only wallet and withdrawal system designed for safe financial operations under high concurrency.  
The system ensures consistent balances, prevents double spending, and maintains audit-ready transaction records.

## Tech Stack
- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Jest / Supertest (testing)

## Features
- JWT authentication
- Wallet balance management
- HMAC-protected withdrawal requests
- Idempotent withdrawal handling
- Optimistic concurrency for balance safety
- Immutable transaction logs
- Admin wallet seeding endpoint

## Architecture
The backend follows a layered structure separating routes, services, and database logic.  
Withdrawals are validated, signature-checked, and processed using database-level safeguards to ensure atomic balance updates and consistent ledger entries.

## Database Design
- **Users:** authentication and profile data  
- **Wallets:** one-to-one with users, uses `Decimal128` for financial precision  
- **Withdrawals:** stores requests with unique idempotency keys  
- **Transactions:** append-only ledger storing before/after balances  

## Security
- JWT-based authentication
- HMAC SHA-256 signature verification for withdrawals
- Input validation and sanitization
- Rate limiting and security middleware

## Concurrency & Idempotency
- Unique idempotency keys prevent duplicate withdrawals
- Wallet versioning with optimistic concurrency control
- Atomic balance checks using database conditions

## Setup

```bash
npm install
cp .env.example .env
npm run dev


### 4. test

```bash
# Run all unit tests
npm run test

# Run individual end-to-end integration and load simulation scripts
npm run test:e2e
npm run test:concurrency
npm run test:scale

# Run with coverage
npm run test:coverage
```