const express = require("express");
const defaultWorkerConfig = require("./config/worker.config");
const { securityHeadersMiddleware } = require("../src/config/security.config");
const { requestIdMiddleware } = require("../src/middlewares/request-id.middleware");
const { createRateLimiter } = require("../src/middlewares/rate-limit.middleware");
const { notFoundHandler, errorHandler } = require("../src/middlewares/error.middleware");
const { createHmacAuthMiddleware } = require("./middleware/hmac-auth.middleware");
const { WorkerExecutionService } = require("./services/worker-execution.service");
const { createWorkerController } = require("./controllers/worker.controller");
const { createWorkerRouter } = require("./routes/worker.routes");

function createWorkerApp(overrides = {}) {
  const config = { ...defaultWorkerConfig, ...overrides };
  const workerExecutionService = new WorkerExecutionService(config);
  const controller = createWorkerController(workerExecutionService);
  const hmacAuthMiddleware = createHmacAuthMiddleware({
    getSecret: () => config.secret,
    replayWindowMs: config.replayWindowMs
  });

  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(requestIdMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(
    express.json({
      limit: config.maxCodeSizeBytes + config.maxInputSizeBytes + 16 * 1024,
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString("utf8");
      }
    })
  );

  const workerRateLimiter = createRateLimiter({
    windowMs: config.rateLimitWindowMs,
    maxRequests: config.rateLimitMaxRequests
  });
  app.use("/internal/v1/execute", workerRateLimiter);

  app.use(createWorkerRouter({ controller, hmacAuthMiddleware }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, config, workerExecutionService };
}

module.exports = { createWorkerApp };
