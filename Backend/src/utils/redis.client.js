const Redis = require("ioredis");
const env = require("../config/env.config");
const logger = require("./logger");

let client = null;

function getRedisClient() {
  if (!env.redisUrl) {
    return null;
  }

  if (!client) {
    client = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false
    });

    client.on("error", (err) => {
      logger.warn("Redis client error", { error: err });
    });
  }

  return client;
}

async function closeRedisClient() {
  if (!client) return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  } finally {
    client = null;
  }
}

module.exports = {
  getRedisClient,
  closeRedisClient
};
