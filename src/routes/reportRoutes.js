/**
 * Report Routes
 * Handles report delivery operations (email dispatch, etc.).
 */

const express = require("express");
const { authenticate } = require("../middleware/auth");
const { validate, sendReportEmailSchema } = require("../utils/validation");
const { sendReportByEmail } = require("../controllers/emailController");

const router = express.Router();

router.use(authenticate);

/**
 * POST /api/reports/send-email
 * Send generated report PDF via email.
 */
router.post("/send-email", validate(sendReportEmailSchema), sendReportByEmail);

module.exports = router;
