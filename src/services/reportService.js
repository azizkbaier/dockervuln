const fs = require("fs");
const path = require("path");
const Scan = require("../models/Scan");
const Vulnerability = require("../models/Vulnerability");
require("../models/User");
const logger = require("../utils/logger");
const { generatePDF } = require("./generatePdf");
const { generateAnalysis } = require("./geminiService");

const REPORT_DIR = path.join(process.cwd(), "reports");

const ensureReportDir = () => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  return REPORT_DIR;
};

const sanitizeFilename = (value) =>
  String(value || "report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "report";

const normalizeVulnerability = (vulnerability) => ({
  cve: vulnerability.cveId || vulnerability.cve || "UNKNOWN",
  cveId: vulnerability.cveId || vulnerability.cve || "UNKNOWN",
  package: vulnerability.packageName || vulnerability.package || "unknown",
  packageName: vulnerability.packageName || vulnerability.package || "unknown",
  severity: String(vulnerability.severity || "unknown").toUpperCase(),
  installedVersion: vulnerability.installedVersion || "unknown",
  fixedVersion: vulnerability.fixedVersion || null,
  description: vulnerability.description || "No description available",
});

const normalizeSummary = (summary = {}) => ({
  critical: Number(summary.critical) || 0,
  high: Number(summary.high) || 0,
  medium: Number(summary.medium) || 0,
  low: Number(summary.low) || 0,
  unknown: Number(summary.unknown) || 0,
  total: Number(summary.total) || 0,
  score: Number(summary.score) || 100,
});

const riskFromScore = (score, summary) => {
  const critical = Number(summary?.critical) || 0;
  const high = Number(summary?.high) || 0;

  if (critical > 0) return "CRITICAL";
  if (high > 10 || score < 40) return "HIGH";
  if (score < 75) return "MEDIUM";
  return "LOW";
};

const buildAiReportPayload = (scan, vulnerabilities) => {
  const summary = normalizeSummary(scan.summary || {});
  const normalizedVulnerabilities = vulnerabilities.map(normalizeVulnerability);
  const score = typeof scan.score === "number" ? scan.score : summary.score;

  return {
    image: scan.imageName,
    imageName: scan.imageName,
    score,
    summary,
    vulnerabilities: normalizedVulnerabilities,
  };
};

const buildReportScanData = (scan, vulnerabilities, aiReport, pdfPath) => ({
  imageName: scan.imageName,
  score: typeof scan.score === "number" ? scan.score : aiReport?.securityRiskAssessment?.score || aiReport?.score || 100,
  summary: normalizeSummary(scan.summary || {}),
  vulnerabilities,
  createdAt: scan.createdAt,
  completedAt: scan.completedAt,
  aiAnalysis: aiReport,
  pdfPath,
});

const generateAiReportForScan = async (scanId, options = {}) => {
  const scan = await Scan.findById(scanId).populate("userId", "email role");
  if (!scan) {
    throw new Error("Scan not found");
  }

  const vulnerabilities = await Vulnerability.find({ scanId }).sort({ severity: 1 });
  const aiInput = buildAiReportPayload(scan, vulnerabilities);
  const aiReport = await generateAnalysis(aiInput, options.gemini || {});
  const reportScanData = buildReportScanData(scan, vulnerabilities, aiReport);

  ensureReportDir();
  const pdfBuffer = await generatePDF(reportScanData);
  const filename = `${sanitizeFilename(scan.imageName)}-${scan._id}-${Date.now()}.pdf`;
  const pdfPath = path.join(REPORT_DIR, filename);
  fs.writeFileSync(pdfPath, pdfBuffer);

  const finalReport = {
    ...aiReport,
    pdfPath,
    fileName: filename,
    imageName: scan.imageName,
    score: reportScanData.score,
    summary: reportScanData.summary,
    vulnerabilities: aiInput.vulnerabilities,
  };

  scan.reportStatus = "generated";
  scan.pdfPath = pdfPath;
  scan.reportGeneratedAt = new Date();
  scan.reportError = null;
  scan.aiReport = finalReport;
  await scan.save();

  logger.info(`[REPORT] Generated AI PDF for scan=${scanId} path=${pdfPath}`);

  return {
    success: true,
    aiSummary: finalReport.aiSummary || "AI report generated",
    recommendations: finalReport.recommendations || [],
    pdfPath,
    riskLevel: finalReport.riskLevel || riskFromScore(reportScanData.score, reportScanData.summary),
    aiReport: finalReport,
    scan: scan.toObject(),
  };
};

const getStoredAiReport = async (scanId) => {
  const scan = await Scan.findById(scanId);
  if (!scan) {
    throw new Error("Scan not found");
  }

  return {
    scan: scan.toObject(),
    aiReport: scan.aiReport || null,
    pdfPath: scan.pdfPath || null,
    reportStatus: scan.reportStatus || "pending",
    reportGeneratedAt: scan.reportGeneratedAt || null,
  };
};

module.exports = {
  generateAiReportForScan,
  getStoredAiReport,
  buildAiReportPayload,
  normalizeVulnerability,
  normalizeSummary,
  riskFromScore,
};