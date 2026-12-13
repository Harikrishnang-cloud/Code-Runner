const { ERROR_CATEGORIES } = require("../constants/execution.constants");

class AppError extends Error {
  constructor(message, { statusCode = 500, errorCategory = ERROR_CATEGORIES.INTERNAL_ERROR, line = null, isOperational = true } = {}) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errorCategory = errorCategory;
    this.line = line;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

function extractErrorLine(stderr) {
  if (!stderr || typeof stderr !== "string") return null;
  const match = stderr.match(/:(\d+)|\((\d+),|line (\d+)/i);
  return match ? Number(match[1] || match[2] || match[3]) : null;
}

function sanitizeOutputText(text, sandboxDir) {
  if (!text || typeof text !== "string") return "";

  let sanitized = text;
  if (sandboxDir) {
    const normalized = sandboxDir.replace(/\\/g, "/");
    const escapedWin = sandboxDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const escapedPosix = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    sanitized = sanitized.replace(new RegExp(escapedWin + "[\\\\/]?", "gi"), "");
    sanitized = sanitized.replace(new RegExp(escapedPosix + "/?", "gi"), "");
  }

  sanitized = sanitized.replace(/[A-Za-z]:\\(?:[^\\/:*?"<>|\r\n]+\\)+/g, "");
  sanitized = sanitized.replace(/\/(?:app|tmp|home|usr|var|Users)\/[^\s:)"']+\//g, "");

  return sanitized.trim();
}

module.exports = {
  AppError,
  extractErrorLine,
  sanitizeOutputText
};
