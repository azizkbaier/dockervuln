/**
 * Authentication Routes
 * Public routes for user registration and login
 */

const express = require("express");
const {
  validate,
  registerSchema,
  loginSchema,
} = require("../utils/validation");
const { authenticate } = require("../middleware/auth");
const {
  register,
  login,
  getCurrentUser,
} = require("../controllers/authController");

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post("/register", validate(registerSchema), register);

/**
 * POST /api/auth/login
 * Login an existing user
 */
router.post("/login", validate(loginSchema), login);

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get("/me", authenticate, getCurrentUser);

module.exports = router;
