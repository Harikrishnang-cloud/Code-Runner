const env = require("../config/env.config");
const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError } = require("../utils/error-handler");

function createRateLimiter({ windowMs = env.rateLimitWindowMs, maxRequests = env.rateLimitMaxRequests } = {}) {
  const hits = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, maxRequests - entry.count);
    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > maxRequests) {
      return next(
        new AppError("Too many requests. Please slow down and try again later.", {
          statusCode: 429,
          errorCategory: ERROR_CATEGORIES.RATE_LIMIT_EXCEEDED
        })
      );
    }

    return next();
  };
}

module.exports = { createRateLimiter };
