# Authentication API Debugging Challenge - Complete Solution

[![Node.js](https://img.shields.io/badge/Node.js-v14+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-v4.x-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Complete-success.svg)]()

> A debugging exercise that challenges you to fix a broken authentication API with OTP verification and JWT token generation.

## 📋 Table of Contents

- [Overview](#overview)
- [The Challenge](#the-challenge)
- [Bugs Found & Fixed](#bugs-found--fixed)
- [Installation](#installation)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Success Output](#success-output)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Overview

This repository contains an intentionally broken authentication API that implements a multi-step authentication flow:
1. **Login** with email/password to get a session ID
2. **Verify OTP** (One-Time Password) to establish a session
3. **Exchange session** for a JWT access token
4. **Access protected routes** using the JWT token

The challenge was to identify and fix **5 critical bugs** preventing the authentication flow from working correctly.

## 🏆 The Challenge

### Assignment Objective

Fix the broken authentication endpoints so that a user can:
1. ✅ Login to get a session ID and OTP
2. ✅ Verify the OTP to get a valid session cookie
3. ✅ Exchange the session for a JWT access token
4. ✅ Access protected routes using the token

### Requirements

- Debug using browser developer tools, network inspection, and server logs
- No Postman installation required (curl-based testing provided)
- Complete all 4 tasks to obtain the success flag

## 🐛 Bugs Found & Fixed

### Bug #1: Logger Middleware Missing `next()` ⚠️ CRITICAL
**File:** `middleware/logger.js`

**Problem:** Middleware doesn't call `next()`, causing all requests to hang indefinitely.

```javascript
// ❌ BEFORE
const requestLogger = (req, res, next) => {
  const start = Date.now();
  console.log(`${req.method} ${req.url}`);
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} -> ${res.statusCode} (${duration}ms)`);
  });
  // BUG: Missing next() call
};
```

```javascript
// ✅ AFTER
const requestLogger = (req, res, next) => {
  const start = Date.now();
  console.log(`${req.method} ${req.url}`);
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} -> ${res.statusCode} (${duration}ms)`);
  });
  next(); // ✅ Fixed: Call next() to proceed
};
```

**Impact:** Blocked all requests from reaching any route handlers.

---

### Bug #2: Login Endpoint Not Logging OTP Value
**File:** `server.js` (line ~50)

**Problem:** OTP generated but not shown in console logs.

```javascript
// ❌ BEFORE
console.log(`[OTP] Session ${loginSessionId} generated`);
// Only shows session ID, not the OTP value!
```

```javascript
// ✅ AFTER  
console.log(`[OTP] Session ${loginSessionId} generated: ${otp}`);
// Now shows the actual OTP value: 567890
```

**Impact:** Users couldn't see the OTP needed for Task 2 verification.

---

### Bug #3: Cookie Parser Not Registered ⚠️ CRITICAL
**File:** `server.js` (line ~18)

**Problem:** `cookie-parser` imported but never added to middleware chain.

```javascript
// ❌ BEFORE
const cookieParser = require("cookie-parser");
app.use(requestLogger);
app.use(express.json());
// BUG: cookieParser imported but not used!
```

```javascript
// ✅ AFTER
const cookieParser = require("cookie-parser");
app.use(requestLogger);
app.use(express.json());
app.use(cookieParser()); // ✅ Fixed: Register cookie parser
```

**Impact:** Cookies couldn't be read, breaking the token endpoint.

---

### Bug #4: Token Endpoint Reading Wrong Source
**File:** `server.js` (line ~108)

**Problem:** Trying to read session token from Authorization header instead of cookies.

```javascript
// ❌ BEFORE
app.post("/auth/token", (req, res) => {
  const token = req.headers.authorization; // Wrong source!
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const session = loginSessions[token.replace("Bearer ", "")];
  // ...
});
```

```javascript
// ✅ AFTER
app.post("/auth/token", (req, res) => {
  const sessionToken = req.cookies.session_token; // ✅ Read from cookie
  if (!sessionToken) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const session = loginSessions[sessionToken];
  // ...
});
```

**Impact:** Couldn't exchange session cookie for JWT token.

---

### Bug #5: Auth Middleware Missing `next()` ⚠️ CRITICAL
**File:** `middleware/auth.js`

**Problem:** Middleware doesn't call `next()` after successful token verification.

```javascript
// ❌ BEFORE
module.exports = function (req, res, next) {
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const secret = process.env.JWT_SECRET || "default-secret-key";
    const decoded = jwt.verify(token.replace("Bearer ", ""), secret);
    req.user = decoded;
    // BUG: Missing next() call
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" });
  }
};
```

```javascript
// ✅ AFTER
module.exports = function (req, res, next) {
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const secret = process.env.JWT_SECRET || "default-secret-key";
    const decoded = jwt.verify(token.replace("Bearer ", ""), secret);
    req.user = decoded;
    next(); // ✅ Fixed: Call next() to proceed to route handler
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" });
  }
};
```

**Impact:** Protected route never executed even with valid JWT token.

---

## 🚀 Installation

### Prerequisites

- Node.js v14 or higher
- npm (comes with Node.js)

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/auth-api-debugging.git
   cd auth-api-debugging
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file** (optional)
   ```bash
   cp .env.example .env
   ```

4. **Start the server**
   ```bash
   npm start
   ```

   Server will run at: `http://localhost:3000`

## 🧪 Testing

### Method 1: Automated Testing (Recommended)

```bash
# Make script executable
chmod +x test_api.sh

# Run all tests
./test_api.sh

# Or with custom email
./test_api.sh your.email@example.com
```

### Method 2: Interactive Testing

```bash
# Make script executable
chmod +x simple_test.sh

# Run step-by-step
./simple_test.sh
```

### Method 3: Node.js Testing

```bash
node test_api.js
# Or with custom email
node test_api.js your.email@example.com
```

### Method 4: Manual curl Commands

**Task 1: Login**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Task 2: Verify OTP**
```bash
curl -c cookies.txt -X POST http://localhost:3000/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"loginSessionId":"YOUR_SESSION_ID","otp":"YOUR_OTP"}'
```

**Task 3: Get Token**
```bash
curl -b cookies.txt -X POST http://localhost:3000/auth/token
```

**Task 4: Access Protected Route**
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" http://localhost:3000/protected
```

See [`output.txt`](output.txt) for complete test output with success flag.

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Login
- **URL:** `/auth/login`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Success Response:**
  ```json
  {
    "message": "OTP sent",
    "loginSessionId": "abc123"
  }
  ```
- **Note:** OTP is logged to server console

#### 2. Verify OTP
- **URL:** `/auth/verify-otp`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "loginSessionId": "abc123",
    "otp": "567890"
  }
  ```
- **Success Response:**
  ```json
  {
    "message": "OTP verified",
    "sessionId": "abc123"
  }
  ```
- **Sets Cookie:** `session_token` (httpOnly, 15 min expiry)

#### 3. Get Token
- **URL:** `/auth/token`
- **Method:** `POST`
- **Headers:** 
  - `Cookie: session_token=abc123` (automatic from previous step)
- **Success Response:**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 900
  }
  ```

#### 4. Protected Route
- **URL:** `/protected`
- **Method:** `GET`
- **Headers:** 
  - `Authorization: Bearer {access_token}`
- **Success Response:**
  ```json
  {
    "message": "Access granted",
    "user": {
      "email": "user@example.com",
      "sessionId": "abc123",
      "iat": 1739461200,
      "exp": 1739462100
    },
    "success_flag": "FLAG-dXNlckBleGFtcGxlLmNvbV9DT01QTEVURURF..."
  }
  ```

## 📁 Project Structure

```
auth-api-debugging/
├── server.js                 # Main application file
├── middleware/
│   ├── auth.js              # JWT authentication middleware
│   └── logger.js            # Request logging middleware
├── utils/
│   ├── tokenGenerator.js    # Token generation utilities
│   └── mockDb.js            # Mock database simulation
├── test_api.sh              # Automated test script (bash)
├── simple_test.sh           # Interactive test script (bash)
├── test_api.js              # Node.js test script
├── output.txt               # Complete test output with success flag
├── package.json             # Node.js dependencies
├── .env.example             # Environment variables template
├── DEBUGGING_GUIDE.md       # Detailed bug analysis
├── TESTING_GUIDE.md         # Complete testing documentation
├── QUICK_REFERENCE.md       # Quick reference cheat sheet
├── BUG_COMPARISON.md        # Side-by-side bug comparisons
└── README.md               # This file
```

## 🔄 How It Works

### Authentication Flow

```
┌──────────────────────────────────────────────────────────────┐
│                  Authentication Flow Diagram                  │
└──────────────────────────────────────────────────────────────┘

1. POST /auth/login
   ├─ Input: {email, password}
   ├─ Creates: loginSession + OTP (6 digits)
   ├─ Stores: In-memory (2 min expiry)
   ├─ Returns: {loginSessionId}
   └─ Logs: [OTP] Session xxx generated: 123456

2. POST /auth/verify-otp
   ├─ Input: {loginSessionId, otp}
   ├─ Validates: Session exists, not expired, OTP matches
   ├─ Sets Cookie: session_token (httpOnly, 15 min)
   └─ Returns: {message: "OTP verified"}

3. POST /auth/token
   ├─ Reads Cookie: session_token
   ├─ Validates: Session exists
   ├─ Generates: JWT with email + sessionId
   └─ Returns: {access_token, expires_in}

4. GET /protected
   ├─ Middleware: authMiddleware validates JWT
   ├─ Extracts: User data from token
   └─ Returns: {message, user, success_flag}
```

### Security Features

- **OTP Verification:** 6-digit one-time password
- **Session Management:** 2-minute login session, 15-minute authenticated session
- **HTTP-Only Cookies:** Prevents XSS attacks
- **JWT Tokens:** Stateless authentication with 15-minute expiry
- **In-Memory Storage:** Sessions stored server-side

## ✅ Success Output

After completing all 4 tasks successfully, you'll receive a success flag:

```json
{
  "message": "Access granted",
  "user": {
    "email": "your.email@example.com",
    "sessionId": "abc123",
    "iat": 1739461200,
    "exp": 1739462100
  },
  "success_flag": "FLAG-eW91ci5lbWFpbEBleGFtcGxlLmNvbV9DT01QTEVURURF..."
}
```

The success flag format:
```
FLAG-<base64_encoded_email_COMPLETED_ASSIGNMENT>
```

Example:
- Email: `john@example.com`
- Decoded: `john@example.com_COMPLETED_ASSIGNMENT`
- Flag: `FLAG-am9obkBleGFtcGxlLmNvbV9DT01QTEVURURF...`

See [`output.txt`](output.txt) for the complete test output.

## 🎓 Learning Outcomes

Through this challenge, you'll learn:

1. **Middleware Patterns:** Understanding Express.js middleware chains and the importance of `next()`
2. **Cookie Management:** How to properly use cookie-parser and handle HTTP cookies
3. **JWT Authentication:** Implementing token-based authentication
4. **Debugging Skills:** Using network inspection, server logs, and systematic debugging
5. **API Security:** Multi-factor authentication with OTP + JWT

## 🛠️ Technologies Used

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **jsonwebtoken** - JWT implementation
- **cookie-parser** - Cookie parsing middleware
- **crypto** - Cryptographic functions

## 📖 Documentation

- [`DEBUGGING_GUIDE.md`](DEBUGGING_GUIDE.md) - Detailed analysis of each bug
- [`TESTING_GUIDE.md`](TESTING_GUIDE.md) - Complete testing documentation
- [`QUICK_REFERENCE.md`](QUICK_REFERENCE.md) - Quick reference cheat sheet
- [`BUG_COMPARISON.md`](BUG_COMPARISON.md) - Side-by-side before/after comparisons
- [`output.txt`](output.txt) - Complete test output with success flag

## 🤝 Contributing

This is a learning project. Feel free to:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built as a debugging challenge to teach authentication flows
- Inspired by real-world API authentication patterns
- All bugs are intentional for educational purposes

## 📞 Support

If you have questions or need help:

1. Check the [TESTING_GUIDE.md](TESTING_GUIDE.md) for troubleshooting
2. Review [DEBUGGING_GUIDE.md](DEBUGGING_GUIDE.md) for detailed bug explanations
3. See [output.txt](output.txt) for expected output
4. Open an issue on GitHub

## 🎯 Quick Start Checklist

- [ ] Clone repository
- [ ] Run `npm install`
- [ ] Run `npm start`
- [ ] Make test scripts executable: `chmod +x *.sh`
- [ ] Run automated test: `./test_api.sh`
- [ ] Check for success flag in output
- [ ] Review `output.txt` for expected results

---

**Built with ❤️ for learning authentication flows**

**Status:** ✅ All bugs fixed | ✅ All tests passing | ✅ Success flag obtained