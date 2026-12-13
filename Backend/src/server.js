const http = require("http");
const env = require("./config/env.config");
const { createApp } = require("./app");
const executionService = require("./services/execution.service");
const { cleanupAllContainers } = require("./sandbox/docker.manager");
const { closeRedisClient } = require("./utils/redis.client");
const logger = require("./utils/logger");

function startServer() {
  const app = createApp();
  const server = http.createServer(app);

  server.on("listening", () => {
    executionService.cleanupStaleWorkspaces().catch((err) => {
      logger.warn("Failed to sweep stale workspaces on startup", { error: err });
    });
    if (env.isProduction && env.corsOrigins.length === 0) {
      logger.warn("CORS_ORIGINS is empty in production; all browser origins will be rejected");
    }
    logger.info("HTTP server listening", {
      host: env.host,
      port: env.port,
      nodeEnv: env.nodeEnv,
      executionMode: env.executionMode
    });
    console.log(`server is running on port ${env.port}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      logger.error("Port already in use", { port: env.port });
      console.error(`Port ${env.port} is already in use.`);
    } else {
      logger.error("HTTP server error", { error: err });
      console.error("Server error:", err);
    }
    process.exit(1);
  });

  const shutdown = async (signal) => {
    logger.info("Graceful shutdown initiated", { signal });
    executionService.cancelAll();
    await cleanupAllContainers();
    await executionService.cleanupAllWorkspaces();
    await closeRedisClient();
    server.close((err) => {
      if (err) {
        logger.error("Error during server shutdown", { error: err });
        process.exit(1);
      }
      logger.info("HTTP server closed cleanly");
      process.exit(0);
    });

    setTimeout(() => {
      logger.warn("Forcing shutdown after timeout");
      process.exit(1);
    }, 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  server.listen(env.port, env.host);
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
