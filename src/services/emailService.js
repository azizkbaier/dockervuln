/**
 * Email Service
 * Sends scan PDF reports through SMTP using Nodemailer.
 */

const fs = require("fs");
const logger = require("../utils/logger");
const {
  createSmtpError,
  getSmtpConfigStatus,
  normalizeSmtpError,
  createTransporterFromConfig,
  verifyTransporter,
} = require("../utils/smtpConfig");

const DEFAULT_EMAIL_TIMEOUT_MS = 30000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  return String(value).toLowerCase() === "true";
};

const isValidEmailAddress = (value) =>
  EMAIL_REGEX.test(String(value || "").trim());

const buildTransporter = () => {
  const smtpStatus = getSmtpConfigStatus({
    logLoaded: false,
    logMissing: true,
  });

  if (!smtpStatus.configured) {
    throw createSmtpError(
      "SMTP_NOT_CONFIGURED",
      "Email service is not configured.",
      503,
      {
        missing: smtpStatus.missing,
      },
    );
  }

  const transporter = createTransporterFromConfig(smtpStatus.config);

  transporter.options.tls = {
    rejectUnauthorized: parseBoolean(
      process.env.SMTP_TLS_REJECT_UNAUTHORIZED,
      true,
    ),
  };

  return transporter;
};

const buildFromAddress = () => {
  const fromAddress = String(process.env.SMTP_FROM || "").trim();

  if (!fromAddress) {
    throw createSmtpError(
      "SMTP_NOT_CONFIGURED",
      "Email service is not configured.",
      503,
      {
        missing: ["SMTP_FROM"],
      },
    );
  }

  return fromAddress;
};

const buildEmailBodyText = ({
  imageName,
  score,
  summary,
  riskLevel,
  optionalMessage,
}) => {
  const critical = Number(summary?.critical) || 0;
  const high = Number(summary?.high) || 0;
  const medium = Number(summary?.medium) || 0;
  const low = Number(summary?.low) || 0;

  return [
    "Hello,",
    "",
    "Your Docker security scan has completed successfully.",
    "",
    `Image: ${imageName}`,
    `Security Score: ${score}%`,
    `Critical: ${critical}`,
    `High: ${high}`,
    `Medium: ${medium}`,
    `Low: ${low}`,
    `Risk Level: ${riskLevel}`,
    "",
    optionalMessage ? `Message: ${optionalMessage}` : null,
    optionalMessage ? "" : null,
    "Please find the PDF report attached.",
    "",
    "Regards,",
    "AI DevSecOps Platform",
  ]
    .filter((line) => line !== null)
    .join("\n");
};

const buildEmailBodyHtml = ({
  imageName,
  score,
  summary,
  riskLevel,
  aiSummary,
  optionalMessage,
}) => {
  const critical = Number(summary?.critical) || 0;
  const high = Number(summary?.high) || 0;
  const medium = Number(summary?.medium) || 0;
  const low = Number(summary?.low) || 0;

  return `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5; max-width: 640px; margin: 0 auto;">
      <h2 style="color: #1d4ed8; margin-bottom: 12px;">Docker Security Scan Report</h2>
      <p>Hello,</p>
      <p>Your Docker security scan has completed successfully.</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Image</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${imageName}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Security Score</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${score}%</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Critical</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${critical}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>High</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${high}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Medium</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${medium}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Low</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${low}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Risk Level</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${riskLevel}</td></tr>
      </table>
      ${aiSummary ? `<p><strong>Gemini AI Summary:</strong> ${aiSummary}</p>` : ""}
      ${optionalMessage ? `<p><strong>Message:</strong> ${optionalMessage}</p>` : ""}
      <p>Please find the PDF report attached.</p>
      <p>Regards,<br />AI DevSecOps Platform</p>
    </div>
  `;
};

const sendWithTimeout = async (promise, timeoutMs) => {
  let timeoutHandle;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => {
      const timeoutError = new Error(
        `SMTP send timed out after ${timeoutMs}ms`,
      );
      timeoutError.code = "EMAIL_TIMEOUT";
      reject(timeoutError);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutHandle);
  }
};

const sendScanReportEmail = async ({
  recipientEmail,
  imageName,
  score,
  summary,
  riskLevel,
  aiSummary,
  optionalMessage,
  pdfPath,
}) => {
  if (!isValidEmailAddress(recipientEmail)) {
    throw createSmtpError(
      "INVALID_RECIPIENT_EMAIL",
      "Invalid recipient email address.",
      400,
    );
  }

  if (!pdfPath || !fs.existsSync(pdfPath)) {
    const missingPdfError = new Error("PDF report file does not exist");
    missingPdfError.code = "MISSING_PDF";
    throw missingPdfError;
  }

  const transporter = buildTransporter();
  const timeoutMs = Number(
    process.env.SMTP_SEND_TIMEOUT_MS || DEFAULT_EMAIL_TIMEOUT_MS,
  );
  const fromAddress = buildFromAddress();

  await verifyTransporter(transporter, { logResults: false });

  const subject = `Docker Security Scan Report - ${imageName}`;
  const text = buildEmailBodyText({
    imageName,
    score,
    summary,
    riskLevel,
    optionalMessage,
  });
  const html = buildEmailBodyHtml({
    imageName,
    score,
    summary,
    riskLevel,
    aiSummary,
    optionalMessage,
  });

  logger.info(
    `[EMAIL] Sending report for image=${imageName} to=${recipientEmail}`,
  );

  const sendMailPromise = transporter.sendMail({
    from: fromAddress,
    to: recipientEmail,
    subject,
    text,
    html,
    attachments: [
      {
        filename: `scan-report-${String(imageName || "image").replace(/[^a-zA-Z0-9._-]/g, "-")}.pdf`,
        path: pdfPath,
        contentType: "application/pdf",
      },
    ],
  });

  let result;

  try {
    result = await sendWithTimeout(sendMailPromise, timeoutMs);
  } catch (error) {
    throw normalizeSmtpError(error);
  }

  logger.info(`[EMAIL] Sent messageId=${result.messageId}`);

  return {
    messageId: result.messageId,
    accepted: result.accepted || [],
    rejected: result.rejected || [],
  };
};

const normalizeEmailServiceError = (error) => {
  if (!error) {
    return createSmtpError("SMTP_SEND_FAILED", "Failed to send email.", 502);
  }

  if (error.code === "MISSING_PDF") {
    return createSmtpError("MISSING_PDF", error.message, 400);
  }

  if (error.statusCode && error.code) {
    return error;
  }

  return normalizeSmtpError(error);
};

module.exports = {
  sendScanReportEmail,
  buildTransporter,
  isValidEmailAddress,
  normalizeEmailServiceError,
};
