/**
 * Scan Routes
 * Protected routes for container image scanning
 */

const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const { validate, createScanSchema } = require("../utils/validation");
const {
  createScan,
  getScans,
  getScanById,
  deleteScan,
  downloadPDF,
  generateAIReport,
  downloadAIReport,
} = require("../controllers/scanController");
const { getScanReport } = require("../controllers/reportController");

const router = express.Router();

/**
 * All scan routes require authentication
 */
router.use(authenticate);

/**
 * POST /api/scans
 * Create a new scan
 * Access: authenticated users (developer, admin)
 */
router.post("/", validate(createScanSchema), createScan);

/**
 * POST /api/scans/download-pdf
 * Generate PDF report from scan data
 * Access: authenticated users
 */
router.post("/download-pdf", downloadPDF);

/**
 * POST /api/scans/:id/ai-report
 * Generate or refresh AI remediation report from a completed scan
 * Access: scan owner or admin
 */
router.post("/:id/ai-report", generateAIReport);

/**
 * GET /api/scans/:id/ai-report/pdf
 * Download generated AI remediation report PDF
 * Access: scan owner or admin
 */
router.get("/:id/ai-report/pdf", downloadAIReport);

/**
 * GET /api/scans/:id/report
 * Get detailed scan report (JSON format)
 * Access: scan owner or admin
 */
router.get("/:id/report", getScanReport);

/**
 * GET /api/scans
 * Get all scans
 * Access: users see their own scans, admins see all
 */
router.get("/", getScans);

/**
 * GET /api/scans/:id
 * Get scan details with vulnerabilities
 * Access: scan owner or admin
 */
router.get("/:id", getScanById);

/**
 * DELETE /api/scans/:id
 * Delete a scan
 * Access: scan owner or admin
 */
router.delete("/:id", deleteScan);

module.exports = router;
