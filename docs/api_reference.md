# Task API - Reference Documentation

## Authentication Endpoints
All API endpoints prefixed with `/api/auth`.

---

### 1. Register User
Registers a new user account and returns an access token.

- **URL:** `/api/auth/register`
- **Method:** `POST`
- **Auth Required:** No

**Request Body (JSON):**
```json
{
  "name": "John Doe",
  "email": "johndoe@example.com",
  "password": "Password123!"
}
```

**Constraints:**
- `name`: Must not be empty.
- `email`: Must be a valid email format.
- `password`: Minimum 8 characters, containing at least one uppercase letter, one lowercase letter, one number, and one special character (`@$!%*?&`).

**Success Response:**
- **Code:** `201 Created`
- **Content:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "60d5ecb8b392...",
      "name": "John Doe",
      "email": "johndoe@example.com",
      "createdAt": "2026-02-25T00:00:00.000Z",
      "updatedAt": "2026-02-25T00:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 2. Login User
Authenticates an existing user and returns an access token.

- **URL:** `/api/auth/login`
- **Method:** `POST`
- **Auth Required:** No

**Request Body (JSON):**
```json
{
  "email": "johndoe@example.com",
  "password": "Password123!"
}
```

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "60d5ecb8b392...",
      "name": "John Doe",
      "email": "johndoe@example.com",
      "createdAt": "2026-02-25T00:00:00.000Z",
      "updatedAt": "2026-02-25T00:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Response:**
- **Code:** `401 Unauthorized`
- **Content:** `{ "success": false, "message": "Invalid email or password" }`

---

### 3. Get Current User Profile
Retrieves the profile of the currently authenticated user.

- **URL:** `/api/auth/me`
- **Method:** `GET`
- **Auth Required:** Yes
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "success": true,
  "data": {
    "_id": "60d5ecb8b392...",
    "name": "John Doe",
    "email": "johndoe@example.com",
    "createdAt": "2026-02-25T00:00:00.000Z",
    "updatedAt": "2026-02-25T00:00:00.000Z"
  }
}
```

**Error Responses:**
- **Code:** `401 Unauthorized`
- **Content:** `{ "success": false, "message": "No token provided" }` 
- **Code:** `404 Not Found`
- **Content:** `{ "success": false, "message": "User not found" }`

---

## Wallet Endpoints

### 4. Get User Wallet
Fetches the current user's wallet schema including available balance.

- **URL:** `/api/wallet/me`
- **Method:** `GET`
- **Auth Required:** Yes
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "status": "success",
  "data": {
    "balance": "1000",
    "currency": "INR",
    "updatedAt": "2026-02-25T03:50:52.466Z"
  }
}
```

---

## Withdrawal Endpoints
All withdrawal endpoints enforce **HMAC Signatures** via the `x-signature` header.

### 5. Create Withdrawal
Initiates a secure, idempotent fund withdrawal from the user's wallet mapped to their destination bank endpoint. Deductions are processed via optimistic concurrency limits.

- **URL:** `/api/withdrawals`
- **Method:** `POST`
- **Auth Required:** Yes
- **Headers:** 
  - `Authorization: Bearer <your_jwt_token>`
  - `x-signature: <hmac_sha256_hash_of_server_secret>`

**Request Body (JSON):**
*Note: Due to Node.js / Express parser properties, keys must sort uniformly for signature alignment on the client.*
```json
{
  "amount": "1000",
  "destination": "bank-acc-demo-1"
}
```

**Constraints:**
- `amount`: Must be strictly passed as a parseable string mapping to a floating-point integer. Cannot be negative or zero.
- `destination`: Required.

**Success Response:**
- **Code:** `201 Created`
- **Content:**
```json
{
  "success": true,
  "status": "success",
  "data": {
    "_id": "9491acb29...",
    "amount": {
         "$numberDecimal": "1000"
    },
    "destination": "bank-acc-demo-1",
    "status": "pending",
    "idempotencyKey": "uuid-v4-hash"
  }
}
```

**Idempotency Handling:**
Identical API requests passing a matching exact `x-signature` buffer string alongside identically structured headers process instantly responding `201` via the cache logic rather than deducting from the original payload.

**Failed HMAC Response:**
- **Code:** `403 Forbidden`
- **Content:** `{ "success": false, "message": "Invalid payload signature" }`

**Insufficient Funds Error:**
- **Code:** `400 Bad Request`
- **Content:** `{ "success": false, "message": "Insufficient balance" }`

---

### 6. Get My Withdrawals
Retrieves a list of all withdrawals made by the authenticated user.

- **URL:** `/api/withdrawals/my`
- **Method:** `GET`
- **Auth Required:** Yes
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "status": "success",
  "data": [
    {
      "_id": "60d5ecb8b392...",
      "amount": { "$numberDecimal": "1000" },
      "destination": "bank-acc-demo-1",
      "status": "success",
      "userId": "60d5ecb8b392...",
      "createdAt": "2026-02-25T00:00:00.000Z"
    }
  ]
}
```

---

### 7. Get Withdrawal by ID
Retrieves details of a specific withdrawal. Users can only access their own withdrawals.

- **URL:** `/api/withdrawals/:id`
- **Method:** `GET`
- **Auth Required:** Yes
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "status": "success",
  "data": {
    "_id": "60d5ecb8b392...",
    "amount": { "$numberDecimal": "1000" },
    "destination": "bank-acc-demo-1",
    "status": "pending",
    "userId": "60d5ecb8b392..."
  }
}
```

**Error Responses:**
- **Code:** `403 Forbidden`
- **Content:** `{ "status": "error", "message": "Forbidden access to this withdrawal" }`
- **Code:** `404 Not Found`
- **Content:** `{ "status": "error", "message": "Withdrawal not found" }`

---

## Transaction Endpoints

### 8. Get My Transactions
Retrieves a paginated list of all transaction logs (deposits, deductions, refunds) for the authenticated user.

- **URL:** `/api/transactions/my`
- **Method:** `GET`
- **Auth Required:** Yes
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Query Parameters (Optional):**
- `page` (default: 1)
- `limit` (default: 10)

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "status": "success",
  "results": 1,
  "data": [
    {
      "_id": "60d5ecb8b392...",
      "walletId": "60d5ecb8b392...",
      "type": "deduction",
      "amount": { "$numberDecimal": "1000" },
      "balanceBefore": { "$numberDecimal": "5000" },
      "balanceAfter": { "$numberDecimal": "4000" },
      "referenceId": "60d5ecb8b392...",
      "description": "Withdrawal to bank account bank-acc-demo-1",
      "createdAt": "2026-02-25T00:00:00.000Z"
    }
  ]
}
```

---

## Admin Endpoints

### 9. Admin Seed Wallet
Deposits raw funds artificially back into a user's wallet (Useful for QA pipelines and load testing mocks).

- **URL:** `/api/admin/seed-wallet`
- **Method:** `POST`
- **Auth Required:** Yes (Normally restricted to `Admin` token RBAC policies)
- **Headers:** `Authorization: Bearer <your_jwt_token>`

**Request Body (JSON):**
```json
{
  "userId": "60d5ecb8b392...",
  "amount": 5000
}
```

**Success Response:**
- **Code:** `200 OK`
- **Content:**
```json
{
  "success": true,
  "data": {
    "balance": "5000"
  }
}
```
