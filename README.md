# ContainerGuard

A DevSecOps platform for container vulnerability scanning and management.

## Overview

ContainerGuard provides a production-ready backend for scanning Docker container images for vulnerabilities using Trivy, managing scan results, and implementing role-based access control.

## Features

- **User Authentication**: JWT-based authentication with role-based access control (RBAC)
- **Container Scanning**: Integration with Trivy for comprehensive vulnerability scanning
- **Vulnerability Management**: Store, manage, and analyze vulnerabilities
- **Security First**: Helmet.js, rate limiting, input validation, and security best practices
- **Production Ready**: Monolithic Node.js/Express architecture with MongoDB
- **Comprehensive Error Handling**: Centralized error handling and logging
- **Role-Based Access**: Admin and Developer roles with appropriate permissions

## Architecture

```
src/
├── config/          # Configuration files (database, environment)
├── controllers/     # Request handlers
├── middleware/      # Express middleware (auth, error handling)
├── models/          # Mongoose schemas
├── routes/          # API routes
├── services/        # Business logic (Trivy integration)
├── utils/           # Utility functions (JWT, validation)
├── app.js          # Express app setup
└── server.js       # Server entry point
```

## Prerequisites

- **Node.js**: v16 or higher
- **MongoDB**: Local or cloud instance (Atlas)
- **Trivy**: Installed and available in PATH
- **npm**: Package manager

### Install Trivy

```bash
# macOS (Homebrew)
brew install trivy

# Linux (Ubuntu/Debian)
wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | apt-key add -
echo "deb https://aquasecurity.github.io/trivy-repo/deb $(lsb_release -sc) main" | tee -a /etc/apt/sources.list.d/trivy.list
apt-get update && apt-get install -y trivy

# Windows (Chocolatey)
choco install trivy

# Docker (Alternative)
docker pull aquasec/trivy
```

Verify installation:

```bash
trivy version
```

## Installation

### 1. Clone and Install Dependencies

```bash
cd containerguard
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Update `.env` with your settings:

```env
NODE_ENV=development
PORT=5000
HOST=localhost
MONGODB_URI=mongodb://localhost:27017/containerguard
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=15m
TRIVY_TIMEOUT=300000
CORS_ORIGIN=http://localhost:3000
```

### 3. Start MongoDB

```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas (update MONGODB_URI in .env)
```

### 4. Run the Server

**Development** (with auto-reload):

```bash
npm run dev
```

**Production**:

```bash
npm start
```

Server will start at: `http://localhost:5000`

## API Documentation

### Authentication

#### Register User

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "role": "developer"
}
```

**Response**:

```json
{
  "status": 201,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "...",
      "email": "user@example.com",
      "role": "developer",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": "15m"
  }
}
```

#### Login User

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

#### Get Current User

```http
GET /api/auth/me
Authorization: Bearer <token>
```

---

### Scans

All scan endpoints require authentication via JWT token in `Authorization: Bearer <token>` header.

#### Create Scan

```http
POST /api/scans
Authorization: Bearer <token>
Content-Type: application/json

{
  "imageName": "node:18-alpine"
}
```

**Response**:

```json
{
  "status": 201,
  "message": "Scan completed successfully",
  "data": {
    "scan": {
      "_id": "...",
      "imageName": "node:18-alpine",
      "score": 85,
      "status": "completed",
      "summary": {
        "critical": 0,
        "high": 2,
        "medium": 5,
        "low": 10
      },
      "userId": "...",
      "createdAt": "2024-01-15T10:30:00Z",
      "completedAt": "2024-01-15T10:35:00Z"
    },
    "vulnerabilities": [...]
  }
}
```

#### Get All Scans

```http
GET /api/scans?page=1&limit=10&status=completed
Authorization: Bearer <token>
```

**Query Parameters**:

- `page`: Page number (default: 1)
- `limit`: Results per page (default: 10, max: 100)
- `status`: Filter by status (scanning, completed, failed)

#### Get Scan by ID

```http
GET /api/scans/<scan_id>
Authorization: Bearer <token>
```

Returns scan details with all associated vulnerabilities.

#### Delete Scan

```http
DELETE /api/scans/<scan_id>
Authorization: Bearer <token>
```

---

## Security Features

### Implemented Security Measures

1. **Helmet.js**: Sets secure HTTP headers
2. **CORS**: Configurable cross-origin resource sharing
3. **Rate Limiting**: 100 requests per 15 minutes per IP
4. **JWT Authentication**: Secure token-based authentication
5. **Input Validation**: Joi schema validation on all inputs
6. **Command Injection Prevention**: Image name sanitization in Trivy service
7. **Password Hashing**: bcryptjs with salt rounds (10)
8. **Role-Based Access Control**: Admin and Developer roles
9. **Error Handling**: No stack traces exposed in production

### Best Practices

- Always use HTTPS in production
- Keep `JWT_SECRET` secure and unique
- Use strong, unique passwords
- Regularly update dependencies
- Monitor Trivy updates
- Implement API monitoring and logging

## Role-Based Access Control

### Developer Role

- Create scans for any image
- View only their own scans
- Perform basic scan operations

### Admin Role

- Create scans
- View all scans
- Manage all scan resources
- Access user management features

## Error Handling

The API returns structured error responses:

```json
{
  "status": 400,
  "message": "Validation Error",
  "code": "VALIDATION_ERROR",
  "timestamp": "2024-01-15T10:30:00Z",
  "details": "imageName is required"
}
```

### Common Status Codes

- `200 OK`: Successful request
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists
- `500 Internal Server Error`: Server error

## Scoring System

Vulnerability scores are calculated as:

```
score = 100 - (critical_count × 20 + high_count × 10 + medium_count × 5)
```

Clamped between 0-100. Higher scores indicate fewer/less severe vulnerabilities.

## Development

### Project Structure

- **src/config**: Configuration and database setup
- **src/controllers**: Request handlers and business logic
- **src/middleware**: Express middleware
- **src/models**: Mongoose schemas
- **src/routes**: API route definitions
- **src/services**: External service integration (Trivy)
- **src/utils**: Utility functions

### Adding a New Route

1. Create controller in `src/controllers/`
2. Create route file in `src/routes/`
3. Import route in `src/app.js`

### Dependencies

- **express**: Web framework
- **mongoose**: MongoDB ODM
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT authentication
- **helmet**: Security headers
- **express-rate-limit**: Rate limiting
- **joi**: Input validation
- **cors**: Cross-origin support
- **dotenv**: Environment variables

## Troubleshooting

### MongoDB Connection Failed

- Ensure MongoDB is running: `mongod`
- Check `MONGODB_URI` in `.env`
- Verify network connectivity

### Trivy Not Found

- Install Trivy: See Prerequisites section
- Ensure Trivy is in system PATH: `trivy version`

### JWT Errors

- Verify `JWT_SECRET` is set in `.env`
- Check token expiration time
- Ensure token is in `Authorization: Bearer <token>` format

### Rate Limiting Issues

- Configure `RATE_LIMIT_MAX_REQUESTS` in `.env`
- Adjust window size with `RATE_LIMIT_WINDOW_MS`

## Production Deployment

### Environment Setup

1. Update `.env` with production values
2. Set `NODE_ENV=production`
3. Use strong `JWT_SECRET` (32+ characters)
4. Use MongoDB Atlas or production MongoDB
5. Enable HTTPS
6. Set appropriate `CORS_ORIGIN`

### Performance Optimization

1. Enable MongoDB indexes
2. Use connection pooling
3. Implement caching layer (Redis)
4. Use CDN for static assets
5. Monitor application performance

### Monitoring & Logging

- Implement centralized logging (ELK, Splunk)
- Set up error tracking (Sentry)
- Monitor database performance
- Set up alerts for critical errors

## Contributing

1. Follow the existing code structure
2. Write clean, commented code
3. Test changes thoroughly
4. Update documentation

## License

MIT

## Support

For issues and questions, create an issue in the repository.

---

**Built with security and scalability in mind.**
