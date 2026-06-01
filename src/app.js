/**
 * Express Application Setup
 * Configures routes, middleware, and error handling
 */

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
require("express-async-errors");

const errorHandler = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const scanRoutes = require("./routes/scanRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();

// ==================== Security Middleware ====================

// Helmet helps secure Express apps by setting various HTTP headers
app.use(helmet());

// CORS configuration
const allowedOrigins = Array.from(
  new Set(
    [
      ...(process.env.CORS_ORIGIN || "").split(","),
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]
      .map((origin) => origin.trim())
      .filter(Boolean),
  ),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin ${origin}`));
    },
    credentials: true,
    optionsSuccessStatus: 200,
  }),
);

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// ==================== Body Parser Middleware ====================

// Parse JSON request bodies
app.use(express.json({ limit: "10mb" }));

// Parse URL-encoded request bodies
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// ==================== Request Logging (Simple) ====================

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ==================== Routes ====================

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/scans", scanRoutes);
app.use("/api/reports", reportRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.path} does not exist`,
    timestamp: new Date().toISOString(),
  });
});

// ==================== Error Handling ====================

app.use(errorHandler);

module.exports = app;
