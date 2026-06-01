/**
 * Scan Controller
 * Handles scan operations and vulnerability management
 */

const fs = require("fs");
const path = require("path");
const Scan = require("../models/Scan");
const Vulnerability = require("../models/Vulnerability");
require("../models/User");
const { scanImage } = require("../services/scanService");
const { generatePDF } = require("../services/generatePdf");
const {
  generateAiReportForScan,
  getStoredAiReport,
} = require("../services/reportService");

/**
 * Create a new scan
 * POST /api/scans
 */
const createScan = async (req, res) => {
  const { imageName } = req.body;
  const userId = req.user.id;

  // Create scan record with 'scanning' status
  const scan = new Scan({
    imageName,
    status: "scanning",
    userId,
  });

  await scan.save();

  console.log(`[SCAN] Scan initiated: ${scan._id} for image ${imageName}`);

  // Execute Trivy scan (non-blocking, but we wait for response)
  try {
    const scanResult = await scanImage(imageName);

    if (!scanResult.success) {
      scan.status = "failed";
      scan.errorMessage = scanResult.error || "Unknown scan error";
      scan.completedAt = new Date();
      await scan.save();

      console.error(`[SCAN] Scan failed: ${scan._id}`, scanResult.error);

      return res.status(400).json({
        status: 400,
        message: "Scan failed",
        error: scanResult.error,
        data: scan,
        timestamp: new Date().toISOString(),
      });
    }

    // Update scan with results
    // trivyService returns structured response with summary.score
    scan.summary = scanResult.summary || scan.summary;
    const resolvedScore =
      scanResult?.summary && typeof scanResult.summary.score === "number"
        ? scanResult.summary.score
        : typeof scanResult.score === "number"
          ? scanResult.score
          : scan.score;
    scan.score = resolvedScore;
    scan.status = "completed";
    scan.completedAt = new Date();
    await scan.save();

    // Save vulnerabilities
    if (scanResult.vulnerabilities && scanResult.vulnerabilities.length > 0) {
      const vulnerabilitiesData = scanResult.vulnerabilities.map((vuln) => ({
        scanId: scan._id,
        cveId: vuln.cveId,
        severity: vuln.severity,
        packageName: vuln.packageName,
        installedVersion: vuln.installedVersion,
        fixedVersion: vuln.fixedVersion,
        description: vuln.description,
      }));

      await Vulnerability.insertMany(vulnerabilitiesData);

      console.log(
        `[SCAN] Stored ${vulnerabilitiesData.length} vulnerabilities for scan ${scan._id}`,
      );
    }

    let aiReportResult = null;
    try {
      aiReportResult = await generateAiReportForScan(scan._id);
      console.log(`[REPORT] AI report generated for scan ${scan._id}`);
    } catch (reportError) {
      console.error(
        `[REPORT] AI report generation failed for scan ${scan._id}:`,
        reportError,
      );

      scan.reportStatus = "failed";
      scan.reportError = reportError.message;
      await scan.save();
    }

    console.log(`[SCAN] Scan completed: ${scan._id}`);

    // Fetch vulnerabilities for response
    const vulnerabilities = await Vulnerability.find({ scanId: scan._id });
    const storedAiReport = aiReportResult?.aiReport || scan.aiReport || null;
    const pdfPath = aiReportResult?.pdfPath || scan.pdfPath || null;
    const responseScan = aiReportResult?.scan || scan.toObject();

    res.status(201).json({
      success: true,
      message: "Scan completed successfully",
      summary: scanResult.summary,
      vulnerabilities,
      scan: responseScan,
      aiReport: storedAiReport,
      pdfPath,
      reportStatus:
        aiReportResult?.scan?.reportStatus || scan.reportStatus || "pending",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    scan.status = "failed";
    scan.errorMessage = error.message;
    scan.completedAt = new Date();
    await scan.save();

    console.error(`[SCAN] Unexpected error: ${scan._id}`, error);

    res.status(500).json({
      status: 500,
      message: "Scan processing error",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
      data: scan,
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Get all scans for user (or all scans if admin)
 * GET /api/scans
 */
const getScans = async (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const { status, page = 1, limit = 10 } = req.query;

  // Build query
  const query = userRole === "admin" ? {} : { userId };

  if (status) {
    query.status = status;
  }

  // Pagination
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // Max 100 per page
  const skip = (pageNum - 1) * limitNum;

  // Execute query
  const scans = await Scan.find(query)
    .populate("userId", "email role")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const total = await Scan.countDocuments(query);

  res.status(200).json({
    status: 200,
    message: "Scans retrieved successfully",
    data: {
      scans,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
    timestamp: new Date().toISOString(),
  });
};

/**
 * Get scan by ID with vulnerabilities
 * GET /api/scans/:id
 */
const getScanById = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  // Validate ObjectId
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({
      status: 400,
      message: "Invalid scan ID",
      code: "INVALID_ID",
      timestamp: new Date().toISOString(),
    });
  }

  const scan = await Scan.findById(id).populate("userId", "email role");

  if (!scan) {
    return res.status(404).json({
      status: 404,
      message: "Scan not found",
      code: "SCAN_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  // Authorization: User can only see their own scans, unless they're admin
  if (userRole !== "admin" && scan.userId._id.toString() !== userId) {
    return res.status(403).json({
      status: 403,
      message: "Forbidden: You do not have access to this scan",
      code: "FORBIDDEN",
      timestamp: new Date().toISOString(),
    });
  }

  // Fetch vulnerabilities
  const vulnerabilities = await Vulnerability.find({ scanId: id }).sort({
    severity: -1,
  });

  res.status(200).json({
    status: 200,
    message: "Scan retrieved successfully",
    data: {
      scan: scan.toObject(),
      vulnerabilities,
    },
    timestamp: new Date().toISOString(),
  });
};

/**
 * Delete scan and associated vulnerabilities
 * DELETE /api/scans/:id
 */
const deleteScan = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  // Validate ObjectId
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({
      status: 400,
      message: "Invalid scan ID",
      code: "INVALID_ID",
      timestamp: new Date().toISOString(),
    });
  }

  const scan = await Scan.findById(id);

  if (!scan) {
    return res.status(404).json({
      status: 404,
      message: "Scan not found",
      code: "SCAN_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  // Authorization: User can only delete their own scans, unless they're admin
  if (userRole !== "admin" && scan.userId.toString() !== userId) {
    return res.status(403).json({
      status: 403,
      message: "Forbidden: You cannot delete this scan",
      code: "FORBIDDEN",
      timestamp: new Date().toISOString(),
    });
  }

  // Delete scan and vulnerabilities
  await Scan.deleteOne({ _id: id });
  await Vulnerability.deleteMany({ scanId: id });

  console.log(`[SCAN] Deleted scan: ${id}`);

  res.status(200).json({
    status: 200,
    message: "Scan deleted successfully",
    data: { id },
    timestamp: new Date().toISOString(),
  });
};

/**
 * Download scan as PDF report
 * POST /api/scans/download-pdf
 */
const downloadPDF = async (req, res) => {
  try {
    const { scanData } = req.body;

    if (!scanData) {
      return res.status(400).json({
        status: 400,
        message: "Scan data is required",
        code: "MISSING_SCAN_DATA",
        timestamp: new Date().toISOString(),
      });
    }

    console.log(`[PDF] Generating PDF for: ${scanData.imageName}`);

    // Generate PDF
    let pdfBuffer;
    try {
      pdfBuffer = await generatePDF(scanData);
      console.log(
        `[PDF] PDF generated successfully: ${pdfBuffer.length} bytes`,
      );
    } catch (pdfError) {
      console.error("[PDF] Puppeteer error:", pdfError.message);
      console.error("[PDF] Full error:", pdfError);
      return res.status(500).json({
        status: 500,
        message: "PDF generation failed",
        error:
          process.env.NODE_ENV === "development" ? pdfError.message : undefined,
        timestamp: new Date().toISOString(),
      });
    }

    if (!pdfBuffer || pdfBuffer.length === 0) {
      console.error("[PDF] Generated empty PDF buffer");
      return res.status(500).json({
        status: 500,
        message: "Generated PDF is empty",
        timestamp: new Date().toISOString(),
      });
    }

    // Verify PDF header
    if (
      pdfBuffer[0] !== 0x25 ||
      pdfBuffer[1] !== 0x50 ||
      pdfBuffer[2] !== 0x44 ||
      pdfBuffer[3] !== 0x46
    ) {
      console.error(
        "[PDF] Invalid PDF header detected:",
        Buffer.from(pdfBuffer.slice(0, 4)).toString("hex"),
      );
      return res.status(500).json({
        status: 500,
        message: "Generated PDF has invalid format",
        timestamp: new Date().toISOString(),
      });
    }

    // Set response headers
    const filename = `scan-report-${scanData.imageName.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${Date.now()}.pdf`;

    // Clear any previous headers that might interfere
    res.clearCookie("path");

    // Set correct headers for PDF download - order matters!
    res.setHeader("Content-Type", "application/pdf; charset=utf-8");
    res.setHeader("Content-Length", pdfBuffer.length);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"; filename*=UTF-8''${filename}`,
    );
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.setHeader("X-Content-Type-Options", "nosniff");

    console.log(`[PDF] Sending PDF: ${filename} (${pdfBuffer.length} bytes)`);
    console.log(
      `[PDF] PDF Header (hex):`,
      Buffer.from(pdfBuffer.slice(0, 20)).toString("hex"),
    );

    // Send PDF as binary
    res.status(200).send(pdfBuffer);
  } catch (error) {
    console.error("[PDF] Unexpected error:", error);
    console.error("[PDF] Stack trace:", error.stack);

    // Make sure we haven't already sent headers
    if (!res.headersSent) {
      res.status(500).json({
        status: 500,
        message: "Failed to generate PDF report",
        error:
          process.env.NODE_ENV === "development" ? error.message : undefined,
        timestamp: new Date().toISOString(),
      });
    } else {
      // Headers already sent, just end the response
      res.end();
    }
  }
};

const generateAIReport = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({
      status: 400,
      message: "Invalid scan ID",
      code: "INVALID_ID",
      timestamp: new Date().toISOString(),
    });
  }

  const scan = await Scan.findById(id).populate("userId", "email role");

  if (!scan) {
    return res.status(404).json({
      status: 404,
      message: "Scan not found",
      code: "SCAN_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  if (userRole !== "admin" && scan.userId._id.toString() !== userId) {
    return res.status(403).json({
      status: 403,
      message: "Forbidden: You do not have access to this scan",
      code: "FORBIDDEN",
      timestamp: new Date().toISOString(),
    });
  }

  const report = await generateAiReportForScan(id);

  return res.status(200).json({
    success: true,
    message: "AI report generated successfully",
    aiSummary: report.aiSummary,
    recommendations: report.recommendations,
    pdfPath: report.pdfPath,
    riskLevel: report.riskLevel,
    aiReport: report.aiReport,
    scan: report.scan,
    timestamp: new Date().toISOString(),
  });
};

const downloadAIReport = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({
      status: 400,
      message: "Invalid scan ID",
      code: "INVALID_ID",
      timestamp: new Date().toISOString(),
    });
  }

  const scan = await Scan.findById(id).populate("userId", "email role");

  if (!scan) {
    return res.status(404).json({
      status: 404,
      message: "Scan not found",
      code: "SCAN_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  if (userRole !== "admin" && scan.userId._id.toString() !== userId) {
    return res.status(403).json({
      status: 403,
      message: "Forbidden: You do not have access to this scan",
      code: "FORBIDDEN",
      timestamp: new Date().toISOString(),
    });
  }

  let pdfPath = scan.pdfPath;
  if (!pdfPath || !fs.existsSync(pdfPath)) {
    const report = await generateAiReportForScan(id);
    pdfPath = report.pdfPath;
  }

  if (!pdfPath || !fs.existsSync(pdfPath)) {
    return res.status(404).json({
      status: 404,
      message: "Generated PDF report not found",
      code: "REPORT_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  const filename = `scan-report-${path.basename(pdfPath)}`;
  return res.download(path.resolve(pdfPath), filename);
};

module.exports = {
  createScan,
  getScans,
  getScanById,
  deleteScan,
  downloadPDF,
  generateAIReport,
  downloadAIReport,
};
