const nodemailer = require("nodemailer");
const logger = require("./logger");

const REQUIRED_SMTP_FIELDS = [
  { envKey: "SMTP_HOST", prop: "host" },
  { envKey: "SMTP_PORT", prop: "port" },
  { envKey: "SMTP_USER", prop: "user" },
  { envKey: "SMTP_PASS", prop: "pass" },
  { envKey: "SMTP_FROM", prop: "from" },
];

const createSmtpError = (code, message, statusCode, details = {}) => {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;

  return Object.assign(error, details);
};

const getSmtpEnv = () => ({
  host: String(process.env.SMTP_HOST || "").trim(),
  port: String(process.env.SMTP_PORT || "").trim(),
  user: String(process.env.SMTP_USER || "").trim(),
  pass: String(process.env.SMTP_PASS || "").trim(),
  from: String(process.env.SMTP_FROM || "").trim(),
});

const getMissingVars = (smtpEnv) =>
  REQUIRED_SMTP_FIELDS.filter(({ prop }) => !smtpEnv[prop]).map(
    ({ envKey }) => envKey,
  );

const getInvalidPortError = (port) => {
  if (!port) {
    return null;
  }

  const parsedPort = Number(port);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0) {
    return createSmtpError(
      "SMTP_INVALID_PORT",
      "Invalid SMTP_PORT in .env",
      500,
    );
  }

  return null;
};

const getSmtpConfigStatus = ({ logLoaded = false, logMissing = true } = {}) => {
  const smtpEnv = getSmtpEnv();
  const missing = getMissingVars(smtpEnv);

  if (missing.length > 0) {
    if (logMissing) {
      missing.forEach((variableName) => {
        logger.warn(`Missing ${variableName} in .env`);
      });
    }

    return {
      configured: false,
      missing,
      config: null,
    };
  }

  const invalidPortError = getInvalidPortError(smtpEnv.port);
  if (invalidPortError) {
    if (logMissing) {
      logger.warn(invalidPortError.message);
    }

    return {
      configured: false,
      missing: ["SMTP_PORT"],
      config: null,
      error: invalidPortError,
    };
  }

  if (logLoaded) {
    logger.info("[SMTP CONFIG LOADED]");
  }

  return {
    configured: true,
    missing: [],
    config: {
      host: smtpEnv.host,
      port: Number(smtpEnv.port),
      user: smtpEnv.user,
      pass: smtpEnv.pass,
      from: smtpEnv.from,
    },
  };
};

const createTransporterFromConfig = (config) =>
  nodemailer.createTransport({
    host: config.host,
    port: Number(config.port),
    secure: false,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 10000),
    greetingTimeout: Number(process.env.SMTP_GREETING_TIMEOUT_MS || 10000),
    socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 20000),
  });

const normalizeSmtpError = (error) => {
  if (!error) {
    return createSmtpError("SMTP_SEND_FAILED", "Failed to send email.", 502);
  }

  if (error.statusCode && error.code) {
    return error;
  }

  if (error.code === "SMTP_NOT_CONFIGURED") {
    return createSmtpError(
      "SMTP_NOT_CONFIGURED",
      "Email service is not configured.",
      503,
      error,
    );
  }

  if (error.code === "INVALID_RECIPIENT_EMAIL") {
    return createSmtpError(
      "INVALID_RECIPIENT_EMAIL",
      "Invalid recipient email address.",
      400,
      error,
    );
  }

  if (
    error.code === "EMAIL_TIMEOUT" ||
    error.code === "ETIMEDOUT" ||
    error.code === "ESOCKET" ||
    error.code === "ECONNECTION" ||
    error.code === "EHOSTUNREACH"
  ) {
    return createSmtpError(
      "SMTP_TIMEOUT",
      "Unable to connect to SMTP server.",
      504,
      error,
    );
  }

  if (error.code === "EAUTH" || error.responseCode === 535) {
    return createSmtpError(
      "SMTP_INVALID_CREDENTIALS",
      "SMTP credentials are invalid.",
      502,
      error,
    );
  }

  if (error.code === "EENVELOPE") {
    return createSmtpError(
      "INVALID_RECIPIENT_EMAIL",
      "Invalid recipient email address.",
      400,
      error,
    );
  }

  return createSmtpError(
    error.code || "SMTP_SEND_FAILED",
    error.message || "Failed to send email.",
    error.statusCode || 502,
    error,
  );
};

const verifyTransporter = async (transporter, { logResults = true } = {}) => {
  try {
    await transporter.verify();

    if (logResults) {
      logger.info("[SMTP VERIFY SUCCESS]");
    }

    return true;
  } catch (error) {
    const normalizedError = normalizeSmtpError(error);

    if (logResults) {
      logger.warn("[SMTP VERIFY FAILED]", {
        code: normalizedError.code,
        message: normalizedError.message,
      });
    }

    throw normalizedError;
  }
};

const verifySmtpConnection = async ({ logResults = true } = {}) => {
  const smtpStatus = getSmtpConfigStatus({
    logLoaded: false,
    logMissing: true,
  });

  if (!smtpStatus.configured) {
    const error = createSmtpError(
      "SMTP_NOT_CONFIGURED",
      "Email service is not configured.",
      503,
      {
        missing: smtpStatus.missing,
      },
    );

    if (logResults) {
      logger.warn("Email service is not configured.");
    }

    throw error;
  }

  const transporter = createTransporterFromConfig(smtpStatus.config);
  return verifyTransporter(transporter, { logResults });
};

module.exports = {
  createSmtpError,
  getSmtpConfigStatus,
  normalizeSmtpError,
  createTransporterFromConfig,
  verifyTransporter,
  verifySmtpConnection,
};
