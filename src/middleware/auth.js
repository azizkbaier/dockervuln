/**
 * Authentication Middleware
 * Protects routes and validates JWT tokens
 */

const { verifyToken } = require("../utils/jwt");

/**
 * Authenticate user via JWT
 * Verifies token and attaches user info to request
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      status: 401,
      message: "Unauthorized: No token provided",
      code: "NO_TOKEN",
      timestamp: new Date().toISOString(),
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    console.error("[AUTH] Token verification failed:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        status: 401,
        message: "Unauthorized: Token expired",
        code: "TOKEN_EXPIRED",
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(401).json({
      status: 401,
      message: "Unauthorized: Invalid token",
      code: "INVALID_TOKEN",
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Authorize user based on role
 * @param {...string} allowedRoles - Roles allowed to access the route
 * @returns {Function} Middleware function
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 401,
        message: "Unauthorized: User not authenticated",
        code: "NOT_AUTHENTICATED",
        timestamp: new Date().toISOString(),
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 403,
        message: "Forbidden: Insufficient permissions",
        code: "INSUFFICIENT_PERMISSIONS",
        requiredRoles: allowedRoles,
        userRole: req.user.role,
        timestamp: new Date().toISOString(),
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize,
};
