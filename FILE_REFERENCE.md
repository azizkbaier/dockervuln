# ContainerGuard Project - Complete File Reference

## 📚 Project Documentation

| File                                             | Purpose                                                    |
| ------------------------------------------------ | ---------------------------------------------------------- |
| [README.md](README.md)                           | Complete project documentation, setup guide, API reference |
| [COMPLETION_SUMMARY.md](COMPLETION_SUMMARY.md)   | Week 1 implementation summary with file listing            |
| [CONFIGURATION_GUIDE.md](CONFIGURATION_GUIDE.md) | Environment variables reference and configuration          |
| [API_TESTING_GUIDE.js](API_TESTING_GUIDE.js)     | API endpoint examples and testing workflow                 |

---

## 🚀 Configuration Files

| File                | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `.env`              | Environment variables (development) - DO NOT COMMIT |
| `.env.example`      | Environment variables template                      |
| `.gitignore`        | Git ignore rules                                    |
| `package.json`      | Dependencies and npm scripts                        |
| `package-lock.json` | Locked dependency versions                          |

---

## 📂 Source Code Structure

### Root Server Files

```
src/
├── server.js          Entry point with graceful shutdown
└── app.js             Express app configuration
```

### Configuration

```
src/config/
└── database.js        MongoDB connection setup
```

### Models (Mongoose Schemas)

```
src/models/
├── User.js            User schema with password hashing
├── Scan.js            Container scan schema
└── Vulnerability.js   Vulnerability schema
```

### Controllers (Request Handlers)

```
src/controllers/
├── authController.js  Register, Login, getCurrentUser
└── scanController.js  Scan CRUD operations
```

### Middleware

```
src/middleware/
├── auth.js            JWT authentication & authorization
└── errorHandler.js    Centralized error handling
```

### Routes (Endpoint Definitions)

```
src/routes/
├── authRoutes.js      Authentication endpoints
└── scanRoutes.js      Scan management endpoints
```

### Services (Business Logic)

```
src/services/
└── trivyService.js    Trivy integration & scanning
```

### Utilities

```
src/utils/
├── jwt.js             JWT token generation & verification
└── validation.js      Joi input validation schemas
```

---

## 🔧 Quick Start Scripts

| File             | Platform    | Purpose                       |
| ---------------- | ----------- | ----------------------------- |
| `quickstart.sh`  | Linux/macOS | Setup and verification script |
| `quickstart.bat` | Windows     | Setup and verification script |

**Run**:

```bash
# Linux/macOS
bash quickstart.sh

# Windows
quickstart.bat
```

---

## 📋 Complete File Tree

```
containerguard/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── scanController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Scan.js
│   │   └── Vulnerability.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── scanRoutes.js
│   ├── services/
│   │   └── trivyService.js
│   ├── utils/
│   │   ├── jwt.js
│   │   └── validation.js
│   ├── app.js
│   └── server.js
├── .env
├── .env.example
├── .gitignore
├── API_TESTING_GUIDE.js
├── COMPLETION_SUMMARY.md
├── CONFIGURATION_GUIDE.md
├── README.md
├── package.json
├── package-lock.json
├── quickstart.bat
├── quickstart.sh
└── FILE_REFERENCE.md (this file)
```

---

## 🎯 Files by Responsibility

### Authentication & Security

- `src/models/User.js` - User schema with bcrypt hashing
- `src/controllers/authController.js` - Register/login logic
- `src/routes/authRoutes.js` - Auth endpoints
- `src/middleware/auth.js` - JWT verification & authorization
- `src/utils/jwt.js` - Token generation/verification

### Input Validation

- `src/utils/validation.js` - Joi validation schemas
- Used by all controllers

### Container Scanning

- `src/services/trivyService.js` - Trivy wrapper
- `src/models/Scan.js` - Scan schema
- `src/models/Vulnerability.js` - Vulnerability schema
- `src/controllers/scanController.js` - Scan operations
- `src/routes/scanRoutes.js` - Scan endpoints

### Error Handling

- `src/middleware/errorHandler.js` - Centralized error responses

### Configuration

- `src/config/database.js` - MongoDB setup
- `src/app.js` - Express middleware setup
- `src/server.js` - Server initialization

---

## 📖 File Descriptions

### src/server.js

**Lines**: ~70
**Exports**: None (entry point)
**Purpose**:

- Loads environment variables
- Connects to MongoDB
- Starts Express server
- Handles graceful shutdown (SIGTERM, SIGINT)

**Key Functions**:

- `startServer()` - Initialize and start server

### src/app.js

**Lines**: ~90
**Exports**: Express app instance
**Purpose**:

- Configure security middleware (Helmet, CORS, rate-limit)
- Mount routes
- Error handling

**Middleware Stack**:

1. Helmet (security headers)
2. CORS
3. Rate limiting
4. Body parser
5. Request logging
6. Routes
7. 404 handler
8. Error handler

### src/config/database.js

**Lines**: ~50
**Exports**: `{ connectDB, disconnectDB }`
**Purpose**:

- MongoDB connection management
- Connection status logging
- Error handling

### src/models/User.js

**Lines**: ~80
**Exports**: Mongoose User model
**Purpose**:

- Define user schema (email, password, role)
- Pre-save hook for password hashing
- `comparePassword()` method for auth
- `toJSON()` for response formatting

**Schema Fields**:

- email (unique, validated)
- password (selected: false)
- role (admin | developer)
- createdAt, updatedAt (timestamps)

### src/models/Scan.js

**Lines**: ~70
**Exports**: Mongoose Scan model
**Purpose**:

- Define scan schema
- Calculate risk scores
- Store scan history

**Schema Fields**:

- imageName, score, status
- summary (critical, high, medium, low counts)
- userId, timestamps
- Indexes for performance

### src/models/Vulnerability.js

**Lines**: ~60
**Exports**: Mongoose Vulnerability model
**Purpose**:

- Define vulnerability schema
- Link to scans
- Store CVE information

**Schema Fields**:

- cveId, severity, packageName
- installedVersion, fixedVersion
- description, timestamps

### src/controllers/authController.js

**Lines**: ~120
**Exports**: `{ register, login, getCurrentUser }`
**Purpose**:

- Handle authentication requests
- User registration with validation
- Login with password verification
- Get current user info

**Key Functions**:

- `register()` - Create new user, return token
- `login()` - Verify credentials, return token
- `getCurrentUser()` - Get authenticated user

### src/controllers/scanController.js

**Lines**: ~250
**Exports**: `{ createScan, getScans, getScanById, deleteScan }`
**Purpose**:

- Scan creation and execution
- Vulnerability storage
- Scan retrieval with filtering
- User isolation and access control

**Key Functions**:

- `createScan()` - Scan image, save results
- `getScans()` - List scans (paginated)
- `getScanById()` - Get single scan + vulnerabilities
- `deleteScan()` - Delete scan and vulns

### src/routes/authRoutes.js

**Lines**: ~30
**Exports**: Express router
**Purpose**:

- Define authentication endpoints
- Apply validation middleware

**Endpoints**:

- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me

### src/routes/scanRoutes.js

**Lines**: ~40
**Exports**: Express router
**Purpose**:

- Define scan endpoints
- Apply authentication middleware

**Endpoints**:

- POST /api/scans
- GET /api/scans
- GET /api/scans/:id
- DELETE /api/scans/:id

### src/middleware/auth.js

**Lines**: ~100
**Exports**: `{ authenticate, authorize }`
**Purpose**:

- JWT verification
- Role-based authorization
- Access control

**Key Functions**:

- `authenticate()` - Verify JWT token
- `authorize(...roles)` - Check user role

### src/middleware/errorHandler.js

**Lines**: ~120
**Exports**: Error handler middleware
**Purpose**:

- Centralized error responses
- Error type detection
- Secure error messages (production)

**Handled Errors**:

- ValidationError, CastError
- Duplicate key, JWT errors
- Custom errors, generic errors

### src/services/trivyService.js

**Lines**: ~240
**Exports**: `{ scanImage, sanitizeImageName, mapSeverity, calculateScore, parseTrivyResult }`
**Purpose**:

- Execute Trivy scans
- Parse JSON results
- Extract vulnerabilities
- Calculate risk scores
- Prevent command injection

**Key Functions**:

- `scanImage()` - Main scanning entry point
- `executeTrivyScan()` - Run trivy command
- `parseTrivyResult()` - Parse JSON output
- `calculateScore()` - Compute risk score
- `sanitizeImageName()` - Prevent injection

### src/utils/jwt.js

**Lines**: ~40
**Exports**: `{ generateToken, verifyToken }`
**Purpose**:

- JWT token operations
- Secret management

**Key Functions**:

- `generateToken(userId, role)` - Create JWT
- `verifyToken(token)` - Verify JWT

### src/utils/validation.js

**Lines**: ~150
**Exports**: Joi schemas and validation middleware
**Purpose**:

- Input validation schemas
- Validation middleware factory

**Schemas**:

- registerSchema - User registration
- loginSchema - User login
- createScanSchema - Scan creation

**Key Functions**:

- `validate(schema, source)` - Middleware factory

---

## 📊 Code Statistics

| Category       | Count |
| -------------- | ----- |
| Total Files    | 17    |
| Controllers    | 2     |
| Models         | 3     |
| Routes         | 2     |
| Middleware     | 2     |
| Services       | 1     |
| Utils          | 2     |
| Config         | 1     |
| Server/App     | 2     |
| Documentation  | 4     |
| Config/Scripts | 5     |

**Approximate Lines of Code**:

- Production Code: ~1,500 LOC
- Tests: Ready for integration
- Documentation: ~1,000 LOC

---

## 🔍 Using This Reference

### To understand a component:

1. **Authentication**
   - Start with: `src/middleware/auth.js`
   - Then read: `src/controllers/authController.js`
   - Reference: `src/utils/jwt.js`

2. **Scanning**
   - Start with: `src/controllers/scanController.js`
   - Then read: `src/services/trivyService.js`
   - Reference: `src/models/Scan.js`

3. **Error Handling**
   - Read: `src/middleware/errorHandler.js`
   - Reference: `README.md` (error codes section)

4. **API Structure**
   - Read: `src/routes/authRoutes.js` and `src/routes/scanRoutes.js`
   - Reference: `API_TESTING_GUIDE.js` for examples

---

## 🚀 Next Steps

1. **For Development**:
   - Read README.md for setup
   - Use quickstart.sh/quickstart.bat
   - Refer to API_TESTING_GUIDE.js for testing

2. **For Deployment**:
   - Review CONFIGURATION_GUIDE.md
   - Set up production .env
   - Configure MongoDB Atlas
   - Use PM2 or Docker for running

3. **For Extension**:
   - New models: Add to `src/models/`
   - New endpoints: Create controller + routes
   - New services: Add to `src/services/`
   - Update error handler if needed

---

**Last Updated**: March 2, 2026
**Status**: ✅ Production Ready
