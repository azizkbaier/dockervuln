/**
 * Error Handler Middleware
 * Centralized error handling for all routes
 */

/**
 * Format error response
 * @param {number} status - HTTP status code
 * @param {string} message - Error message
 * @param {string} errorCode - Custom error code
 * @returns {Object} Formatted error object
 */
const formatError = (status, message, errorCode = null) => {
  const error = {
    status,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errorCode) {
    error.code = errorCode;
  }

  if (process.env.NODE_ENV === "development") {
    error.isDevelopment = true;
  }

  return error;
};

/**
 * Error handler middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const errorHandler = (err, req, res, next) => {
  console.error("[ERROR]", {
    message: err.message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  // Handle Mongoose Validation Errors
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
    return res.status(400).json(formatError(400, messages, "VALIDATION_ERROR"));
  }

  // Handle Mongoose Cast Errors (Invalid ObjectId)
  if (err.name === "CastError") {
    return res
      .status(400)
      .json(formatError(400, "Invalid ID format", "CAST_ERROR"));
  }

  // Handle Duplicate Key Errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res
      .status(409)
      .json(formatError(409, `${field} already exists`, "DUPLICATE_KEY_ERROR"));
  }

  // Handle JWT Errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json(formatError(401, "Invalid token", "JWT_ERROR"));
  }

  if (err.name === "TokenExpiredError") {
    return res
      .status(401)
      .json(formatError(401, "Token expired", "TOKEN_EXPIRED"));
  }

  // Handle Custom App Errors
  if (err.statusCode) {
    return res
      .status(err.statusCode)
      .json(formatError(err.statusCode, err.message, err.code));
  }

  // Handle generic errors
  const statusCode = err.status || 500;
  const message =
    process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err.message;

  res.status(statusCode).json(formatError(statusCode, message));
};

module.exports = errorHandler;
