const express = require("express");
const cors = require("cors");
const env = require("./config/env.config");
const corsOptions = require("./config/cors.config");
const { securityHeadersMiddleware } = require("./config/security.config");
const { requestIdMiddleware } = require("./middlewares/request-id.middleware");
const { createRateLimiter } = require("./middlewares/rate-limit.middleware");
const { notFoundHandler, errorHandler } = require("./middlewares/error.middleware");
const indexRoutes = require("./routes/index.routes");

function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(requestIdMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(cors(corsOptions));
  app.use(express.json({ limit: env.maxCodeSizeBytes + 16 * 1024 }));

  const executionRateLimiter = createRateLimiter();
  app.use("/run", executionRateLimiter);
  app.use("/api/v1/executions", executionRateLimiter);

  app.use(indexRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
