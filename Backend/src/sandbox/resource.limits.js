const env = require("../config/env.config");

const RESOURCE_LIMITS = Object.freeze({
  cpus: process.env.DOCKER_CPUS || "0.5",
  memory: process.env.DOCKER_MEMORY || "128m",
  memorySwap: process.env.DOCKER_MEMORY_SWAP || "128m",
  pidsLimit: Number.parseInt(process.env.DOCKER_PIDS_LIMIT || "64", 10),
  tmpfsSize: process.env.DOCKER_TMPFS_SIZE || "64m",
  nofileLimit: Number.parseInt(process.env.DOCKER_NOFILE_LIMIT || "64", 10),
  maxFileSizeBytes: Number.parseInt(process.env.DOCKER_MAX_FILE_SIZE_BYTES || String(1024 * 1024), 10),
  maxInputBytes: env.maxInputSizeBytes,
  maxOutputBytes: env.maxOutputSizeBytes,
  defaultTimeoutMs: env.defaultTimeoutMs,
  maxTimeoutMs: env.maxExecutionTimeoutMs,
  dockerTimeoutMs: env.dockerTimeoutMs
});

module.exports = { RESOURCE_LIMITS };
