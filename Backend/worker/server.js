const http = require("http");
const { createWorkerApp } = require("./app");
const { cleanupAllContainers } = require("../src/sandbox/docker.manager");
const { closeRedisClient } = require("../src/utils/redis.client");
const logger = require("../src/utils/logger");

function startWorkerServer(overrides = {}) {
  const { app, config, workerExecutionService } = createWorkerApp(overrides);
  const server = http.createServer(app);

  server.on("listening", () => {
    workerExecutionService.cleanupStaleWorkspaces().catch((err) => {
      logger.warn("Failed to sweep stale worker workspaces on startup", { error: err });
    });
    logger.info("Worker server listening", {
      host: config.host,
      port: config.port,
      executionMode: config.executionMode
    });
    console.log(`worker is running on ${config.host}:${config.port}`);
  });

  server.on("error", (err) => {
    logger.error("Worker server error", { error: err });
    process.exit(1);
  });

  const shutdown = async (signal) => {
    logger.info("Worker graceful shutdown initiated", { signal });
    workerExecutionService.cancelAll();
    await cleanupAllContainers();
    await workerExecutionService.cleanupAllWorkspaces();
    await closeRedisClient();
    server.close((err) => {
      if (err) {
        logger.error("Error during worker shutdown", { error: err });
        process.exit(1);
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  server.listen(config.port, config.host);
  return { server, workerExecutionService };
}

if (require.main === module) {
  startWorkerServer();
}

module.exports = { startWorkerServer };
