const env = require("../../src/config/env.config");

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const workerConfig = {
  nodeEnv: env.nodeEnv,
  isProduction: env.isProduction,
  port: parsePositiveInt(process.env.WORKER_PORT, 1730),
  host: process.env.WORKER_HOST || "127.0.0.1",
  secret: process.env.WORKER_SECRET || env.workerSecret || "",
  executionMode: (process.env.WORKER_EXECUTION_MODE || (env.isProduction ? "docker" : "auto")).toLowerCase(),
  replayWindowMs: parsePositiveInt(process.env.WORKER_REPLAY_WINDOW_MS, env.workerReplayWindowMs),
  maxConcurrentExecutions: parsePositiveInt(
    process.env.WORKER_MAX_CONCURRENT_EXECUTIONS,
    env.maxConcurrentExecutions
  ),
  maxQueueSize: parsePositiveInt(process.env.WORKER_MAX_QUEUE_SIZE, env.maxQueueSize),
  queueTimeoutMs: parsePositiveInt(process.env.WORKER_QUEUE_TIMEOUT_MS, env.queueTimeoutMs),
  rateLimitWindowMs: parsePositiveInt(process.env.WORKER_RATE_LIMIT_WINDOW_MS, 60 * 1000),
  rateLimitMaxRequests: parsePositiveInt(process.env.WORKER_RATE_LIMIT_MAX_REQUESTS, 120),
  maxCodeSizeBytes: env.maxCodeSizeBytes,
  maxInputSizeBytes: env.maxInputSizeBytes
};

module.exports = workerConfig;
