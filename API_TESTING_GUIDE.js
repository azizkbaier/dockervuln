/**
 * API Documentation Guide
 * Testing the ContainerGuard API
 */

/**
 * HEALTH CHECK
 * GET http://localhost:5000/health
 *
 * No authentication required
 * Response: { status: "OK", timestamp: "..." }
 */

/**
 * ============================================
 * AUTHENTICATION ENDPOINTS
 * ============================================
 */

/**
 * REGISTER USER
 * POST http://localhost:5000/api/auth/register
 *
 * Headers:
 *   Content-Type: application/json
 *
 * Body:
 * {
 *   "email": "developer@example.com",
 *   "password": "SecurePassword123",
 *   "role": "developer"
 * }
 *
 * Response (201):
 * {
 *   "status": 201,
 *   "message": "User registered successfully",
 *   "data": {
 *     "user": {...},
 *     "token": "eyJhbGciOiJIUzI1NiIs...",
 *     "expiresIn": "15m"
 *   }
 * }
 */

/**
 * LOGIN USER
 * POST http://localhost:5000/api/auth/login
 *
 * Headers:
 *   Content-Type: application/json
 *
 * Body:
 * {
 *   "email": "developer@example.com",
 *   "password": "SecurePassword123"
 * }
 *
 * Response (200):
 * {
 *   "status": 200,
 *   "message": "User logged in successfully",
 *   "data": {
 *     "user": {...},
 *     "token": "eyJhbGciOiJIUzI1NiIs...",
 *     "expiresIn": "15m"
 *   }
 * }
 */

/**
 * GET CURRENT USER
 * GET http://localhost:5000/api/auth/me
 *
 * Headers:
 *   Authorization: Bearer <token>
 *
 * Response (200):
 * {
 *   "status": 200,
 *   "message": "User retrieved successfully",
 *   "data": {
 *     "_id": "...",
 *     "email": "developer@example.com",
 *     "role": "developer",
 *     "createdAt": "2024-01-15T10:30:00Z"
 *   }
 * }
 */

/**
 * ============================================
 * SCAN ENDPOINTS
 * ============================================
 */

/**
 * CREATE SCAN
 * POST http://localhost:5000/api/scans
 *
 * Headers:
 *   Content-Type: application/json
 *   Authorization: Bearer <token>
 *
 * Body:
 * {
 *   "imageName": "node:18-alpine"
 * }
 *
 * Valid image formats:
 *   - "alpine:latest"
 *   - "ubuntu:22.04"
 *   - "node:18"
 *   - "nginx:stable"
 *   - "gcr.io/project/image:tag"
 *   - "docker.io/library/postgres:15"
 *
 * Response (201) - On successful scan:
 * {
 *   "status": 201,
 *   "message": "Scan completed successfully",
 *   "data": {
 *     "scan": {
 *       "_id": "507f1f77bcf86cd799439011",
 *       "imageName": "node:18-alpine",
 *       "score": 85,
 *       "status": "completed",
 *       "summary": {
 *         "critical": 0,
 *         "high": 2,
 *         "medium": 5,
 *         "low": 10
 *       },
 *       "userId": "507f1f77bcf86cd799439012",
 *       "createdAt": "2024-01-15T10:30:00Z",
 *       "completedAt": "2024-01-15T10:35:00Z"
 *     },
 *     "vulnerabilities": [
 *       {
 *         "_id": "...",
 *         "scanId": "507f1f77bcf86cd799439011",
 *         "cveId": "CVE-2023-12345",
 *         "severity": "high",
 *         "packageName": "openssl",
 *         "installedVersion": "1.1.1",
 *         "fixedVersion": "1.1.2",
 *         "description": "..."
 *       }
 *     ]
 *   }
 * }
 *
 * Response (400) - On scan failure:
 * {
 *   "status": 400,
 *   "message": "Scan failed",
 *   "error": "Trivy is not installed or not in PATH"
 * }
 */

/**
 * GET ALL SCANS
 * GET http://localhost:5000/api/scans?page=1&limit=10&status=completed
 *
 * Headers:
 *   Authorization: Bearer <token>
 *
 * Query Parameters (all optional):
 *   - page: Page number (default: 1)
 *   - limit: Results per page (default: 10, max: 100)
 *   - status: Filter by status (scanning, completed, failed)
 *
 * Response (200):
 * {
 *   "status": 200,
 *   "message": "Scans retrieved successfully",
 *   "data": {
 *     "scans": [
 *       {
 *         "_id": "507f1f77bcf86cd799439011",
 *         "imageName": "node:18-alpine",
 *         "score": 85,
 *         "status": "completed",
 *         "summary": {...},
 *         "userId": {...},
 *         "createdAt": "2024-01-15T10:30:00Z"
 *       }
 *     ],
 *     "pagination": {
 *       "page": 1,
 *       "limit": 10,
 *       "total": 25,
 *       "pages": 3
 *     }
 *   }
 * }
 *
 * Note: Developers see only their scans. Admins see all scans.
 */

/**
 * GET SCAN BY ID
 * GET http://localhost:5000/api/scans/507f1f77bcf86cd799439011
 *
 * Headers:
 *   Authorization: Bearer <token>
 *
 * Response (200):
 * {
 *   "status": 200,
 *   "message": "Scan retrieved successfully",
 *   "data": {
 *     "scan": {
 *       "_id": "507f1f77bcf86cd799439011",
 *       "imageName": "node:18-alpine",
 *       "score": 85,
 *       "status": "completed",
 *       "summary": {
 *         "critical": 0,
 *         "high": 2,
 *         "medium": 5,
 *         "low": 10
 *       },
 *       "userId": {...},
 *       "createdAt": "2024-01-15T10:30:00Z",
 *       "completedAt": "2024-01-15T10:35:00Z"
 *     },
 *     "vulnerabilities": [...]
 *   }
 * }
 *
 * Response (403) - If user doesn't own scan and isn't admin:
 * {
 *   "status": 403,
 *   "message": "Forbidden: You do not have access to this scan",
 *   "code": "FORBIDDEN"
 * }
 */

/**
 * DELETE SCAN
 * DELETE http://localhost:5000/api/scans/507f1f77bcf86cd799439011
 *
 * Headers:
 *   Authorization: Bearer <token>
 *
 * Response (200):
 * {
 *   "status": 200,
 *   "message": "Scan deleted successfully",
 *   "data": {
 *     "id": "507f1f77bcf86cd799439011"
 *   }
 * }
 *
 * Note: Deletes scan and all associated vulnerabilities
 */

/**
 * ============================================
 * TESTING WORKFLOW
 * ============================================
 */

/*
 * 1. REGISTER USER
 *    POST /api/auth/register
 *    Body: { email, password, role }
 *    Save returned token
 *
 * 2. LOGIN (Optional, for token refresh)
 *    POST /api/auth/login
 *    Body: { email, password }
 *
 * 3. CREATE SCAN
 *    POST /api/scans
 *    Headers: Authorization: Bearer <token>
 *    Body: { imageName }
 *    Save scan._id
 *
 * 4. GET SCAN DETAILS
 *    GET /api/scans/<scan_id>
 *    Headers: Authorization: Bearer <token>
 *    View vulnerabilities
 *
 * 5. GET ALL SCANS
 *    GET /api/scans
 *    Headers: Authorization: Bearer <token>
 *
 * 6. DELETE SCAN (Optional)
 *    DELETE /api/scans/<scan_id>
 *    Headers: Authorization: Bearer <token>
 */

module.exports = {
  // This file is for documentation only
  // Test the API using curl, Postman, or similar tools
};
