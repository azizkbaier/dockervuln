const formatTimestamp = () => new Date().toISOString();

const logger = {
  info: (message, meta) => {
    if (meta !== undefined) {
      console.log(`[INFO] ${formatTimestamp()} ${message}`, meta);
    } else {
      console.log(`[INFO] ${formatTimestamp()} ${message}`);
    }
  },
  warn: (message, meta) => {
    if (meta !== undefined) {
      console.warn(`[WARN] ${formatTimestamp()} ${message}`, meta);
    } else {
      console.warn(`[WARN] ${formatTimestamp()} ${message}`);
    }
  },
  error: (message, meta) => {
    if (meta !== undefined) {
      console.error(`[ERROR] ${formatTimestamp()} ${message}`, meta);
    } else {
      console.error(`[ERROR] ${formatTimestamp()} ${message}`);
    }
  },
};

module.exports = logger;
