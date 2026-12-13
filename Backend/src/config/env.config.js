const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

const defaultOrigins = isProduction
  ? []
  : ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"];

const configuredOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
  : defaultOrigins;

const env = {
  nodeEnv,
  isProduction,
  port: parsePositiveInt(process.env.PORT, 1729),
  host: process.env.HOST || "0.0.0.0",
  corsOrigins: configuredOrigins,
  executionMode: (process.env.EXECUTION_MODE || (isProduction ? "docker" : "auto")).toLowerCase(),
  sandboxDir: path.resolve(__dirname, "../../sandBox"),
  maxCodeSizeBytes: parsePositiveInt(process.env.MAX_CODE_SIZE_BYTES, 64 * 1024),
  maxInputSizeBytes: parsePositiveInt(process.env.MAX_INPUT_SIZE_BYTES, 16 * 1024),
  maxOutputSizeBytes: parsePositiveInt(process.env.MAX_OUTPUT_SIZE_BYTES, 64 * 1024),
  maxConcurrentExecutions: parsePositiveInt(process.env.MAX_CONCURRENT_EXECUTIONS, 5),
  maxQueueSize: parsePositiveInt(process.env.MAX_QUEUE_SIZE, 20),
  queueTimeoutMs: parsePositiveInt(process.env.QUEUE_TIMEOUT_MS, 10000),
  defaultTimeoutMs: parsePositiveInt(process.env.DEFAULT_TIMEOUT_MS, 4000),
  maxExecutionTimeoutMs: parsePositiveInt(process.env.MAX_EXECUTION_TIMEOUT_MS, 30000),
  dockerTimeoutMs: parsePositiveInt(process.env.DOCKER_TIMEOUT_MS, 15000),
  dockerRuntime: (process.env.DOCKER_RUNTIME || "").trim(),
  dockerSeccompProfile: process.env.DOCKER_SECCOMP_PROFILE || "",
  dockerApparmorProfile: process.env.DOCKER_APPARMOR_PROFILE || "",
  workerUrl: (process.env.WORKER_URL || "").trim(),
  workerSecret: process.env.WORKER_SECRET || "",
  workerTimeoutMs: parsePositiveInt(process.env.WORKER_TIMEOUT_MS, 20000),
  workerReplayWindowMs: parsePositiveInt(process.env.WORKER_REPLAY_WINDOW_MS, 30000),
  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60 * 1000),
  rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 60),
  redisUrl: (process.env.REDIS_URL || "").trim(),
  logLevel: (process.env.LOG_LEVEL || (isProduction ? "info" : "debug")).toLowerCase()
};

module.exports = env;
