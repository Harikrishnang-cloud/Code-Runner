const env = require("../config/env.config");
const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError } = require("../utils/error-handler");
const { getRedisClient } = require("../utils/redis.client");
const logger = require("../utils/logger");

function createRateLimiter({
  windowMs = env.rateLimitWindowMs,
  maxRequests = env.rateLimitMaxRequests,
  keyPrefix = "coderunner:rl:"
} = {}) {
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

  async function incrementInRedis(redis, key) {
    const redisKey = `${keyPrefix}${key}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.pexpire(redisKey, windowMs);
    }
    const ttlMs = await redis.pttl(redisKey);
    const resetAt = Date.now() + (ttlMs > 0 ? ttlMs : windowMs);
    return { count, resetAt };
  }

  function incrementInMemory(key) {
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    return entry;
  }

  return async function rateLimitMiddleware(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const redis = getRedisClient();
    let entry;

    if (redis) {
      try {
        entry = await incrementInRedis(redis, key);
      } catch (err) {
        logger.warn("Redis rate limiter fallback to memory", { error: err });
        entry = incrementInMemory(key);
      }
    } else {
      entry = incrementInMemory(key);
    }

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
