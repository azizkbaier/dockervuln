/**
 * Scan Report Controller
 * Handles fetching and formatting scan data for detailed report view
 */

const Scan = require("../models/Scan");
const Vulnerability = require("../models/Vulnerability");
require("../models/User");

/**
 * GET /api/scans/:id/report
 * Fetch scan with detailed vulnerability data formatted for report
 * Returns: { dockerfile, score, summary, vulnerabilities }
 */
const getScanReport = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Fetch scan
    const scan = await Scan.findById(id).populate("userId", "email");

    if (!scan) {
      return res.status(404).json({
        status: 404,
        message: "Scan not found",
        code: "SCAN_NOT_FOUND",
        timestamp: new Date().toISOString(),
      });
    }

    // Verify authorization (user owns scan or is admin)
    if (userRole !== "admin" && scan.userId._id.toString() !== userId) {
      return res.status(403).json({
        status: 403,
        message: "Unauthorized to view this report",
        code: "UNAUTHORIZED",
        timestamp: new Date().toISOString(),
      });
    }

    // Fetch all vulnerabilities for this scan
    const vulnerabilities = await Vulnerability.find({ scanId: id }).sort({
      severity: 1, // Critical first
    });

    // Ensure score matches the stored scan result and terminal totals
    const summary = normalizeSummary(scan.summary || {}, vulnerabilities);
    const score =
      typeof scan.score === "number" ? scan.score : calculateScore(summary);

    // Format vulnerabilities for report
    const formattedVulnerabilities = (vulnerabilities || []).map((vuln) => ({
      id: vuln._id,
      cveId: vuln.cveId || "N/A",
      packageName: vuln.packageName || "Unknown",
      severity: vuln.severity || "unknown",
      installedVersion: vuln.installedVersion || "N/A",
      fixedVersion: vuln.fixedVersion || null,
      description: vuln.description || "No description available",
      references: vuln.references || [],
    }));

    // Generate recommendations based on vulnerabilities
    const recommendations = generateRecommendations(
      scan.summary || {},
      formattedVulnerabilities,
    );

    // Response
    res.status(200).json({
      status: 200,
      message: "Scan report retrieved successfully",
      data: {
        scan: {
          _id: scan._id,
          imageName: scan.imageName,
          status: scan.status,
          createdAt: scan.createdAt,
          completedAt: scan.completedAt,
          userId: scan.userId.email,
          reportStatus: scan.reportStatus || "pending",
          pdfPath: scan.pdfPath || null,
          reportGeneratedAt: scan.reportGeneratedAt || null,
        },
        dockerfile: scan.dockerfile || null, // May be null
        score, // Dynamically calculated
        summary,
        vulnerabilities: formattedVulnerabilities,
        recommendations,
        aiReport: scan.aiReport || null,
        pdfPath: scan.pdfPath || null,
        reportStatus: scan.reportStatus || "pending",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[REPORT] Error fetching scan report:", error);

    if (!res.headersSent) {
      res.status(500).json({
        status: 500,
        message: "Failed to retrieve scan report",
        error:
          process.env.NODE_ENV === "development" ? error.message : undefined,
        timestamp: new Date().toISOString(),
      });
    }
  }
};

/**
 * Calculate risk score dynamically
 * Formula: score = 100 - (critical*25 + high*15 + medium*5 + low*1)
 * Clamped between 0-100
 */
const calculateScore = (summary) => {
  if (!summary) return 100;

  const { critical = 0, high = 0, medium = 0, low = 0 } = summary;

  let score = 100 - (critical * 10 + high * 5 + medium * 2 + low * 1);
  score = Math.max(0, Math.min(100, Math.round(score))); // Clamp 0-100

  return score;
};

const normalizeSummary = (summary, vulnerabilities = []) => {
  const normalized = {
    critical: Number(summary.critical) || 0,
    high: Number(summary.high) || 0,
    medium: Number(summary.medium) || 0,
    low: Number(summary.low) || 0,
    unknown: Number(summary.unknown) || 0,
    total: Number(summary.total) || 0,
  };

  if (!normalized.total) {
    normalized.total = vulnerabilities.length;
  }

  if (!summary.unknown && vulnerabilities.length > 0) {
    const counted =
      normalized.critical +
      normalized.high +
      normalized.medium +
      normalized.low;
    normalized.unknown = Math.max(0, vulnerabilities.length - counted);
  }

  if (!normalized.total) {
    normalized.total =
      normalized.critical +
      normalized.high +
      normalized.medium +
      normalized.low +
      normalized.unknown;
  }

  return normalized;
};

/**
 * Generate security recommendations based on findings
 */
const generateRecommendations = (summary, vulnerabilities) => {
  const recommendations = [];

  const { critical = 0, high = 0, medium = 0, low = 0 } = summary;

  // Critical vulnerabilities
  if (critical > 0) {
    recommendations.push({
      priority: "CRITICAL",
      title: "Address Critical Vulnerabilities Immediately",
      description: `${critical} critical vulnerability/ies found. These pose immediate security risks.`,
      action:
        "Update affected packages to patched versions or find alternatives.",
      command: "apt-get update && apt-get upgrade -y",
    });
  }

  // High vulnerabilities
  if (high > 0) {
    recommendations.push({
      priority: "HIGH",
      title: "Patch High-Severity Vulnerabilities",
      description: `${high} high-severity vulnerability/ies require urgent attention.`,
      action: "Plan and execute patches within your maintenance window.",
      command: "apt-get update && apt-get upgrade -y",
    });
  }

  // Medium vulnerabilities
  if (medium > 0) {
    recommendations.push({
      priority: "MEDIUM",
      title: "Review Medium-Severity Vulnerabilities",
      description: `${medium} medium-severity issue(s) should be reviewed.`,
      action: "Update packages when feasible.",
      command: "apt-get update && apt-get upgrade -y",
    });
  }

  // General recommendations
  recommendations.push({
    priority: "INFO",
    title: "Use Minimal Base Images",
    description:
      "Alpine, distroless, and scratch images reduce attack surface.",
    action:
      "Migrate to minimal base images (alpine, distroless) where possible.",
    command: "FROM alpine:latest",
  });

  recommendations.push({
    priority: "INFO",
    title: "Implement Regular Scanning",
    description: "Establish a process to regularly scan base images.",
    action: "Integrate Trivy into CI/CD pipeline for automated scanning.",
    command: "trivy image --format json myapp:latest",
  });

  return recommendations;
};

module.exports = {
  getScanReport,
};
