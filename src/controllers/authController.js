/**
 * Authentication Controller
 * Handles user registration and login
 */

const User = require("../models/User");
const { generateToken } = require("../utils/jwt");

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = async (req, res) => {
  const { email, password, role } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({
      status: 409,
      message: "Email already registered",
      code: "EMAIL_EXISTS",
      timestamp: new Date().toISOString(),
    });
  }

  // Create new user
  const user = new User({
    email,
    password,
    role: role || "developer",
  });

  await user.save();

  // Generate token
  const token = generateToken(user._id, user.role);

  console.log(`[AUTH] User registered: ${email} (${user.role})`);

  res.status(201).json({
    status: 201,
    message: "User registered successfully",
    data: {
      user: user.toJSON(),
      token,
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    },
    timestamp: new Date().toISOString(),
  });
};

/**
 * Login user
 * POST /api/auth/login
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  // Find user by email (include password field for comparison)
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return res.status(401).json({
      status: 401,
      message: "Invalid email or password",
      code: "INVALID_CREDENTIALS",
      timestamp: new Date().toISOString(),
    });
  }

  // Compare password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return res.status(401).json({
      status: 401,
      message: "Invalid email or password",
      code: "INVALID_CREDENTIALS",
      timestamp: new Date().toISOString(),
    });
  }

  // Generate token
  const token = generateToken(user._id, user.role);

  console.log(`[AUTH] User logged in: ${email}`);

  res.status(200).json({
    status: 200,
    message: "User logged in successfully",
    data: {
      user: user.toJSON(),
      token,
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    },
    timestamp: new Date().toISOString(),
  });
};

/**
 * Get current user info
 * GET /api/auth/me
 */
const getCurrentUser = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({
      status: 404,
      message: "User not found",
      code: "USER_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  res.status(200).json({
    status: 200,
    message: "User retrieved successfully",
    data: user.toJSON(),
    timestamp: new Date().toISOString(),
  });
};

module.exports = {
  register,
  login,
  getCurrentUser,
};
