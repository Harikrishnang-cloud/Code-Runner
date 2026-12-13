const env = require("../config/env.config");

const LEVEL_PRIORITY = Object.freeze({
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
});

const SENSITIVE_KEYS = new Set(["code", "password", "token", "secret", "authorization", "apikey", "api_key"]);

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== "object") return {};
  const cleaned = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      cleaned[key] = "[REDACTED]";
    } else if (value instanceof Error) {
      cleaned[key] = { name: value.name, message: value.message };
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function shouldLog(level) {
  const current = LEVEL_PRIORITY[env.logLevel] ?? LEVEL_PRIORITY.info;
  return (LEVEL_PRIORITY[level] ?? LEVEL_PRIORITY.info) <= current;
}

function writeLog(level, message, meta = {}) {
  if (!shouldLog(level)) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...sanitizeMeta(meta)
  };

  const serialized = JSON.stringify(entry);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

const logger = {
  error: (message, meta) => writeLog("error", message, meta),
  warn: (message, meta) => writeLog("warn", message, meta),
  info: (message, meta) => writeLog("info", message, meta),
  debug: (message, meta) => writeLog("debug", message, meta)
};

module.exports = logger;
