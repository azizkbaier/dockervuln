/**
 * Email History Model
 * Tracks report delivery events and status.
 */

const mongoose = require("mongoose");

const emailHistorySchema = new mongoose.Schema(
  {
    recipientEmail: {
      type: String,
      required: [true, "Recipient email is required"],
      trim: true,
      lowercase: true,
      index: true,
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Scan",
      required: [true, "Report ID is required"],
      index: true,
    },
    imageName: {
      type: String,
      required: [true, "Image name is required"],
      trim: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["success", "failed"],
        message: "Status must be either success or failed",
      },
      required: true,
      index: true,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

emailHistorySchema.index({ reportId: 1, sentAt: -1 });
emailHistorySchema.index({ recipientEmail: 1, sentAt: -1 });

module.exports = mongoose.model("EmailHistory", emailHistorySchema);
