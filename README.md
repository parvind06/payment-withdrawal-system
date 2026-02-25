# Fintech Withdrawal System API

## Project Overview

A production-grade, backend-only wallet and withdrawal management system. The platform is designed to handle high-concurrency financial transactions safely, ensuring consistency, preventing double-spending, and maintaining idempotent operations through strict database constraints and optimistic locking.

## Tech Stack

*   **Runtime Environment:** Node.js
*   **Framework:** Express.js
*   **Language:** TypeScript
*   **Database:** MongoDB
*   **ODM:** Mongoose
*   **Testing:** Jest, Supertest
*   **Security:** Helmet, Express Rate Limit, JSON Web Tokens (JWT), HMAC SHA-256

## Core Features

*   JWT-based authentication
*   Wallet balance management
*   Secure withdrawals with HMAC signature verification
*   Idempotent withdrawal processing via globally unique keys
*   Optimistic concurrency control with transaction-safe balance deduction
*   Immutable transaction logging for guaranteed auditing
*   Admin endpoints for seeding wallet balances and managing system configurations

## High-Level Architecture Explanation

The architecture revolves around a layered service pattern isolating routing, business logic, and database access logic. The system processes withdrawal requests asynchronously via a background worker construct. When a withdrawal is requested, the system verifies the client payload signature, ensures the idempotency key is unique, locks the wallet document contextually using optimistic concurrency controls, deducts the precise amount natively within the database layer, and spawns parallel immutable transaction ledger records documenting the exact balance states.

## Database Design Summary

*   **User Schema:** Stores authentication credentials and base profile information.
*   **Wallet Schema:** Interfaces a strictly 1-to-1 relation with the User schema. Utilizes MongoDB `Decimal128` data types to prevent floating point inaccuracies during financial calculations. Enforces Mongoose `optimisticConcurrency` features tracking atomic document versioning (`__v`).
*   **Withdrawal Schema:** Represents the extraction of funds to an external destination. Implements a globally unique index on `idempotencyKey` to atomically reject duplicate submissions and enforce safe retries.
*   **Transaction Schema:** An append-only, immutable ledger. Records the exact context, amount, `balanceBefore`, and `balanceAfter` of operations targeting a Wallet document.

## Security Approach

*   **HMAC Validation:** Critical financial endpoints require the `x-signature` header. Payloads are sorted, serialized, and digested using HMAC SHA-256 bound to the `JWT_SECRET` ensuring tamper-proof and replay-protected transmissions.
*   **Input Validation:** Incoming requests are strictly sanitized to prevent NoSQL injection, parameter pollution, and mass assignment exploits.
*   **Auth Flow:** Standard bearer token architecture utilizing short-lived Access Tokens.

## Concurrency and Idempotency Handling Strategy

To mitigate race conditions and double-spending under heavy concurrent load:

1.  **Idempotency:** A unique index on `Withdrawal.idempotencyKey` forces MongoDB to throw an `E11000 duplicate key error` during simultaneous duplicate requests, neutralizing race conditions natively at the disk layer before business logic execution.
2.  **Optimistic Locking:** The `Wallet` schema enforces `__v` version tracking. Concurrent modifications targeting the same wallet document inherently fail their save operations if the baseline version mismatches, triggering the service layer to catch the resulting `TransientTransactionError` and automatically retry the transaction block via exponential backoff.
3.  **Atomic Conditions:** Deductions utilize `$gte` operators ensuring that database-level numeric evaluations block insufficient fund deductions independent of application-level validation logic.

## Environment Setup Instructions

1.  Ensure Node.js and MongoDB are installed on the host system.
2.  Clone the repository and run `npm install` to resolve dependencies.
3.  Copy `.env.example` to `.env` and map the required configuration variables:
    *   `PORT`
    *   `MONGODB_URI`
    *   `JWT_SECRET`
    *   `JWT_EXPIRES_IN`
    *   `CORS_ORIGIN`
    *   `RATE_LIMIT_MAX_REQUESTS`
4.  Start the development server using `npm run dev` or compile the project using `npm run build` followed by `npm start`.

## Database Setup or Migration Instructions

MongoDB operates schema-less structurally, but Mongoose enforces application-layer validation. No external migration runner or DDL execution is strictly necessary. Simply point the application to an active `MONGODB_URI` and execute the application lifecycle; Mongoose will initialize the collections and build out the necessary unique indexes (such as the idempotency constraints) natively upon the first connection bind.

## Recommended Seed Folder Structure

A local development environment requires deterministic, baseline configurations. The system provides integrated tools to populate the local database with functional users, funded wallets, and historical transaction ledgers to facilitate immediate UI integration and endpoint testing.

```text
prisma/                       # Or custom /scripts directory
├── seed.ts                   # Main orchestration entry point
├── data/
│   ├── users.json            # Base profile definitions
│   └── wallets.json          # Initial target capacities
└── factories/
    ├── userFactory.ts        # Generation routines for bulk account creation
    ├── walletFactory.ts      # Routines to tie wallets to generated users
    └── transactionFactory.ts # Spawns randomized historical ledger entries
```

### Seed Scripts Explanation for Local Development

*   **Database initialization scripts (`seed.ts`):** The primary script should tear down existing non-production collections safely to establish a clean slate.
*   **Seeder scripts for users, wallets, and sample transactions:** Individual factories should sequentially map predefined mock data or dynamically construct heavy arrays of randomized users. Each user generation must synchronously spawn the corresponding wallet to mimic the production registration workflow.
*   **Setup utilities:** Additional utilities exist to rapidly inject 10,000+ transaction rows to verify pagination limits and database indexing scalability locally.

## Folder Structure Overview

```text
src/
├── controllers/    # Request handling, response formatting, and input destructuring
├── middlewares/    # Security execution, rate limiting, signature verification
├── models/         # Mongoose schema definitions and database indexing constraints
├── repositories/   # Abstracted database interaction logic
├── routes/         # Express router bindings and endpoint definitions
├── services/       # Core business logic, transaction retries, and ledger writes
└── workers/        # Asynchronous background job processors
```

## Assumptions and Engineering Decisions

*   **MongoDB over SQL:** Chosen for the flexibility of polymorphic ledger schemas and native horizontal scale, heavily leveraging the `Decimal128` data type to patch traditional NoSQL floating point weaknesses.
*   **Soft Deletes:** Deletions across the system implement boolean flagging rather than hard document removal to preserve strict financial auditing trails indefinitely.
*   **Background Workers:** Simulating external bank transfers involves arbitrary network delays. Structuring this as an asynchronous queue prevents the main Express event loop from blocking during downstream network latencies.

## Future Improvements

*   Integration of an external robust queue mechanism (e.g., Redis + BullMQ) to persist background worker states across container restarts or horizontal scaling events.
*   Transitioning JWT state management to strictly HTTP-Only secure cookies to neutralize XSS extraction vectors.
*   Expanding the administrative endpoints to support complex aggregation pipelines tracking system-wide liquidity and anomaly detection matrices.