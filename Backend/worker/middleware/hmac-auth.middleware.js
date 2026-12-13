const env = require("../../src/config/env.config");
const { verifySignature } = require("../../src/utils/hmac");
const { AppError } = require("../../src/utils/error-handler");
const { getRedisClient } = require("../../src/utils/redis.client");
const logger = require("../../src/utils/logger");

/**
 * HMAC-SHA256 authentication middleware with timestamp & nonce replay protection.
 * Uses atomic Redis `SET key 1 PX <replayWindowMs> NX` when REDIS_URL is configured
 * for distributed multi-worker replay protection, falling back to an in-memory Map
 * in single-instance mode.
 */
function createHmacAuthMiddleware({ getSecret, replayWindowMs = 30000 } = {}) {
  const seenNonces = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [nonce, expiresAt] of seenNonces.entries()) {
      if (now > expiresAt) {
        seenNonces.delete(nonce);
      }
    }
  }, replayWindowMs);

  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  async function claimNonce(nonce, now) {
    const redis = getRedisClient();
    if (redis) {
      try {
        const result = await redis.set(`coderunner:nonce:${nonce}`, "1", "PX", replayWindowMs, "NX");
        return result === "OK";
      } catch (err) {
        logger.warn("Redis nonce store fallback to memory", { error: err });
      }
    }

    if (seenNonces.has(nonce)) {
      return false;
    }
    seenNonces.set(nonce, now + replayWindowMs);
    return true;
  }

  return async function hmacAuthMiddleware(req, _res, next) {
    const secret = typeof getSecret === "function" ? getSecret() : "";
    if (!secret || (env.isProduction && secret.length < 32)) {
      return next(
        new AppError("Worker authentication secret is not properly configured.", {
          statusCode: 503,
          errorCategory: "WORKER_AUTH_UNCONFIGURED"
        })
      );
    }

    const timestampHeader = req.headers["x-worker-timestamp"];
    const nonce = req.headers["x-worker-nonce"];
    const signature = req.headers["x-worker-signature"];

    if (
      typeof timestampHeader !== "string" ||
      typeof nonce !== "string" ||
      typeof signature !== "string"
    ) {
      logger.warn("Worker auth rejected: missing headers", { requestId: req.requestId });
      return next(
        new AppError("Missing worker authentication headers.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    if (!/^[a-f0-9]{16,64}$/i.test(nonce)) {
      return next(
        new AppError("Invalid worker nonce.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    const timestampMs = Number.parseInt(timestampHeader, 10);
    if (!Number.isFinite(timestampMs)) {
      return next(
        new AppError("Invalid worker timestamp.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    const now = Date.now();
    if (Math.abs(now - timestampMs) > replayWindowMs) {
      logger.warn("Worker auth rejected: stale timestamp", { requestId: req.requestId });
      return next(
        new AppError("Expired worker request timestamp.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    const rawBody = typeof req.rawBody === "string" ? req.rawBody : JSON.stringify(req.body || {});
    const isValid = verifySignature({
      secret,
      timestamp: timestampHeader,
      nonce,
      rawBody,
      signature
    });

    if (!isValid) {
      logger.warn("Worker auth rejected: invalid signature", { requestId: req.requestId });
      return next(
        new AppError("Invalid worker request signature.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    const claimed = await claimNonce(nonce, now);
    if (!claimed) {
      logger.warn("Worker auth rejected: replayed nonce", { requestId: req.requestId });
      return next(
        new AppError("Replayed worker request nonce.", {
          statusCode: 401,
          errorCategory: "UNAUTHORIZED"
        })
      );
    }

    return next();
  };
}

module.exports = { createHmacAuthMiddleware };
