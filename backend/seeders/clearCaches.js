const REDIS_WAIT_MS = 3000;

/**
 * Clears shared caches after a seeder changed their data, so every API instance
 * serves the new data at once instead of after the cache's fresh time.
 * Redis is imported here, not at the top of a seeder, so a dry run never opens a
 * connection. ioredis queues commands while it can't connect, so the wait for
 * "ready" is capped instead of letting the seeder hang when Redis is down.
 * @param {string[]} names  shared-cache names
 */
export const clearCaches = async (names) => {
  const { redisConnection } = await import("../config/redis.js");
  const { clearSharedCache } = await import("../utils/sharedCache.js");
  if (!redisConnection) return;
  try {
    if (redisConnection.status !== "ready")
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Redis not reachable")), REDIS_WAIT_MS);
        redisConnection.once("ready", () => resolve(clearTimeout(timer)));
      });
    console.log(`Cleared ${await clearSharedCache(redisConnection, names)} cached key(s) of ${names.join(", ")}`);
  } catch (err) {
    console.warn(`Cache not cleared (${err.message}); old copies stay until their fresh time ends.`);
  } finally {
    redisConnection.disconnect();
  }
};
