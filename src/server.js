/**
 * Server Entry Point
 * Initializes database connection and starts the Express server
 */

require("dotenv").config();

const app = require("./app");
const { connectDB } = require("./config/database");
const { verifySmtpConnection } = require("./utils/smtpConfig");

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "localhost";

/**
 * Start Server
 */
const startServer = async () => {
  try {
    void verifySmtpConnection({ logResults: true }).catch(() => {
      // Startup should continue even if SMTP is not configured or verification fails.
    });

    // Connect to MongoDB
    await connectDB();

    // Start Express server
    const server = app.listen(PORT, HOST, () => {
      console.log("");
      console.log("========================================");
      console.log("  ContainerGuard Server Started");
      console.log("========================================");
      console.log(`  Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`  Server URL: http://${HOST}:${PORT}`);
      console.log(`  Health Check: http://${HOST}:${PORT}/health`);
      console.log("========================================");
      console.log("");
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        const { disconnectDB } = require("./config/database");
        await disconnectDB();
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error("Forced shutdown!");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
