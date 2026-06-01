/**
 * Scan Model
 * Defines the schema for container image scan documents
 */

const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema(
  {
    imageName: {
      type: String,
      required: [true, "Image name is required"],
      trim: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ["scanning", "completed", "failed"],
        message: "Status must be one of: scanning, completed, or failed",
      },
      default: "scanning",
    },
    summary: {
      critical: {
        type: Number,
        default: 0,
      },
      high: {
        type: Number,
        default: 0,
      },
      medium: {
        type: Number,
        default: 0,
      },
      low: {
        type: Number,
        default: 0,
      },
      unknown: {
        type: Number,
        default: 0,
      },
      total: {
        type: Number,
        default: 0,
      },
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    reportStatus: {
      type: String,
      enum: {
        values: ["pending", "generated", "failed"],
        message: "Report status must be one of: pending, generated, failed",
      },
      default: "pending",
    },
    pdfPath: {
      type: String,
      default: null,
    },
    reportGeneratedAt: {
      type: Date,
      default: null,
    },
    reportError: {
      type: String,
      default: null,
    },
    aiReport: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for performance
scanSchema.index({ userId: 1, createdAt: -1 });
scanSchema.index({ status: 1 });

/**
 * Calculate risk score based on vulnerabilities
 * Production formula (requested):
 * score = 100 - (critical*10 + high*5 + medium*2 + low*1)
 * Minimum score = 0
 */
scanSchema.methods.calculateScore = function () {
  const { critical = 0, high = 0, medium = 0, low = 0 } = this.summary || {};
  let score = 100 - (critical * 10 + high * 5 + medium * 2 + low * 1);
  this.score = Math.max(0, Math.min(100, Math.round(score)));
  return this.score;
};

const Scan = mongoose.model("Scan", scanSchema);

module.exports = Scan;
