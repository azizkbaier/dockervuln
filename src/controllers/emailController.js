/**
 * Email Controller
 * Sends generated scan reports by email and stores delivery history.
 */

const Scan = require("../models/Scan");
const EmailHistory = require("../models/EmailHistory");
const {
  sendScanReportEmail,
  normalizeEmailServiceError,
  isValidEmailAddress,
} = require("../services/emailService");

require("../models/User");

const sendReportByEmail = async (req, res) => {
  const { email, reportId, message } = req.body;
  const userId = req.user.id;
  const userRole = req.user.role;

  if (!isValidEmailAddress(email)) {
    return res.status(400).json({
      status: 400,
      message: "Invalid recipient email address.",
      code: "INVALID_RECIPIENT_EMAIL",
      timestamp: new Date().toISOString(),
    });
  }

  const scan = await Scan.findById(reportId).populate("userId", "email role");

  if (!scan) {
    return res.status(404).json({
      status: 404,
      message: "Report not found",
      code: "REPORT_NOT_FOUND",
      timestamp: new Date().toISOString(),
    });
  }

  if (userRole !== "admin" && scan.userId._id.toString() !== userId) {
    return res.status(403).json({
      status: 403,
      message: "Forbidden: You do not have access to this report",
      code: "FORBIDDEN",
      timestamp: new Date().toISOString(),
    });
  }

  if (!scan.pdfPath) {
    return res.status(400).json({
      status: 400,
      message: "PDF report is missing. Generate the AI report first.",
      code: "PDF_MISSING",
      timestamp: new Date().toISOString(),
    });
  }

  if (scan.status !== "completed") {
    return res.status(400).json({
      status: 400,
      message: "Report email can only be sent for completed scans.",
      code: "SCAN_NOT_COMPLETED",
      timestamp: new Date().toISOString(),
    });
  }

  const summary = scan.summary || {};
  const aiSummary =
    scan.aiReport?.aiSummary || scan.aiReport?.executiveSummary || "";
  const riskLevel =
    scan.aiReport?.riskLevel ||
    (summary.critical > 0
      ? "CRITICAL"
      : summary.high > 0
        ? "HIGH"
        : summary.medium > 0
          ? "MEDIUM"
          : "LOW");

  let historyRecord = null;
  try {
    const mailResult = await sendScanReportEmail({
      recipientEmail: email,
      imageName: scan.imageName,
      score: scan.score ?? 0,
      summary,
      riskLevel,
      aiSummary,
      optionalMessage: message,
      pdfPath: scan.pdfPath,
    });

    historyRecord = await EmailHistory.create({
      recipientEmail: email,
      reportId: scan._id,
      imageName: scan.imageName,
      sentAt: new Date(),
      status: "success",
      initiatedBy: userId,
      errorMessage: null,
    });

    return res.status(200).json({
      success: true,
      message: "Report sent successfully",
      data: {
        recipientEmail: email,
        reportId: scan._id,
        imageName: scan.imageName,
        sentAt: historyRecord.sentAt,
        status: historyRecord.status,
        mail: mailResult,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const smtpError = normalizeEmailServiceError(error);

    await EmailHistory.create({
      recipientEmail: email,
      reportId: scan._id,
      imageName: scan.imageName,
      sentAt: new Date(),
      status: "failed",
      initiatedBy: userId,
      errorMessage: smtpError.message,
    });

    const isMissingPdf = smtpError.code === "MISSING_PDF";

    return res.status(smtpError.statusCode || (isMissingPdf ? 400 : 502)).json({
      status: smtpError.statusCode || (isMissingPdf ? 400 : 502),
      message: isMissingPdf
        ? "PDF report is missing. Generate the AI report first."
        : smtpError.message,
      code: isMissingPdf ? "PDF_MISSING" : smtpError.code,
      timestamp: new Date().toISOString(),
    });
  }
};

module.exports = {
  sendReportByEmail,
};
