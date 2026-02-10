A production-ready Authentication REST API built with Node.js, TypeScript, Express, and MongoDB, following clean architecture, strong typing, and security best practices.

This project implements Signup, Login, JWT Authentication, and Protected Profile APIs.

✨ Features

🔐 JWT Authentication (Access Token)

📝 User Registration (Signup)

🔑 User Login

👤 Protected Get Profile API

🔒 Password hashing with bcrypt

🛡️ Security middleware (Helmet, CORS, Rate Limiting)

🚫 No sensitive data exposure (password never returned)

⚙️ Environment-based configuration

🧼 Clean & minimal TypeScript codebase

🧰 Tech Stack
Backend

Node.js (18+)

TypeScript (strict mode)

Express.js

Database

MongoDB

Mongoose ODM

Security & Utilities

JWT (jsonwebtoken)

bcrypt

express-validator

Helmet

CORS

express-rate-limit

Winston (logging)

📁 Project Structure
task-management-api/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   └── db.ts
│   ├── controllers/
│   │   └── auth.controller.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   ├── models/
│   │   └── user.model.ts
│   ├── routes/
│   │   └── auth.routes.ts
│   ├── services/
│   │   └── auth.service.ts
│   ├── utils/
│   │   ├── asyncHandler.ts
│   │   ├── bcrypt.ts
│   │   ├── jwt.ts
│   │   └── logger.ts
│   └── interfaces/
│       └── user.interface.ts
├── .env
├── package.json
├── tsconfig.json
└── README.md

⚙️ Environment Configuration

Create a .env file in the project root:

# Server
NODE_ENV=development
PORT=3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/auth_db

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=1h


⚠️ Never commit .env to GitHub

🚀 Installation & Running
1️⃣ Install Dependencies
npm install

2️⃣ Run in Development
npm run dev

3️⃣ Build & Run Production
npm run build
npm start

📌 API Endpoints
🔐 Authentication APIs
✅ Register User
POST /api/auth/register


Request Body

{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Test@1234"
}


Response

{
  "success": true,
  "data": {
    "user": {
      "_id": "65c8...",
      "name": "Test User",
      "email": "test@example.com",
      "isActive": true
    },
    "accessToken": "jwt_token_here"
  }
}

✅ Login User
POST /api/auth/login


Request Body

{
  "email": "test@example.com",
  "password": "Test@1234"
}

🔒 Get User Profile (Protected)
GET /api/auth/me


Headers

Authorization: Bearer <ACCESS_TOKEN>


Response

{
  "success": true,
  "data": {
    "_id": "65c8...",
    "name": "Test User",
    "email": "test@example.com",
    "isActive": true
  }
}

🧪 Testing with curl
Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"Test@1234"}'

Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test@1234"}'

Get Profile
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

🛡️ Security Highlights

bcrypt password hashing

JWT token expiration

Helmet security headers

Rate limiting

MongoDB injection protection

No password exposure in responses

📦 Available Scripts
{
  "dev": "nodemon src/server.ts",
  "build": "tsc",
  "start": "node dist/server.js"
}

📌 Author

Parvind Paswan
Backend Developer
(Node.js • TypeScript • MongoDB)