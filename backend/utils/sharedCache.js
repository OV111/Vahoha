import process from "node:process";
import { promisify } from "node:util";
import { gzip, gunzip } from "node:zlib";
import { createTtlCache, isCachingEnabled } from "./ttlCache.js";

// Not imported under Vitest: config/redis.js loads backend/.env and opens a connection.
const defaultClient = process.env.VITEST ? null : (await import("../config/redis.js")).redisConnection;

// A cache shared by every API instance through Redis: one copy for all of them,
// one clear reaches all of them, and it survives restarts and deploys.
//
// Mongo stays the source of truth and nothing is ever written through the cache,
// so every failure here costs a slower request, never lost or wrong data:
//  - Redis down -> a per-process ttlCache takes over;
//  - Redis slow -> skipped after COMMAND_TIMEOUT_MS;
//  - unreadable value -> treated as a miss and deleted.
//
// Each entry is fresh for `freshMs`, then served stale while one background load
// refreshes it, and dropped by Redis after `keepMs`, so unread keys free memory.
// A loader may return null ("doesn't exist"); that is kept for `missingMs` only.
//
// This Redis also holds the BullMQ queue (noeviction): above WRITE_LIMIT of
// maxmemory the cache stops writing, so it can never starve queued jobs.
//
// Same caller rules as ttlCache: data must be the same for everyone, and values
// go through JSON (a Date or ObjectId comes back as a string).

const COMMAND_TIMEOUT_MS = 300;
const KEY_PREFIX = "cache:";
const MAX_VALUE_BYTES = 256 * 1024;
const WRITE_LIMIT = 0.7;
const MEMORY_CHECK_MS = 60_000;

const zip = promisify(gzip);
const unzip = promisify(gunzip);

const withTimeout = (promise) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Redis cache timeout")), COMMAND_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

// ±10%, so keys written together don't all expire in the same second.
const jitter = (ms) => Math.round(ms * (0.9 + Math.random() * 0.2));

const encode = (data, freshMs) => zip(JSON.stringify({ until: Date.now() + jitter(freshMs), data }));
const decode = async (buffer) => JSON.parse(await unzip(buffer));

const stats = new Map(); // cache name -> counters, for /health

/** Counters of every shared cache, for /health. */
export const sharedCacheStats = () => Object.fromEntries([...stats].map(([name, s]) => [name, { ...s }]));

/** Redis memory use as a fraction of maxmemory, or null when unknown or unlimited (local Redis). */
export const redisMemoryUse = async (client = defaultClient) => {
  if (client?.status !== "ready") return null;
  try {
    const info = await withTimeout(client.info("memory"));
    const used = Number(info.match(/used_memory:(\d+)/)?.[1]);
    const max = Number(info.match(/maxmemory:(\d+)/)?.[1]);
    return max ? used / max : null;
  } catch {
    return null;
  }
};

const memoryGuards = new WeakMap(); // client -> { allowed }

/** Whether the cache may write: false while Redis is above WRITE_LIMIT of maxmemory. */
const writesAllowed = (client) => {
  let guard = memoryGuards.get(client);
  if (!guard) {
    guard = { allowed: true };
    memoryGuards.set(client, guard);
    const check = async () => {
      const use = await redisMemoryUse(client);
      guard.allowed = use === null || use < WRITE_LIMIT;
    };
    check();
    setInterval(check, MEMORY_CHECK_MS).unref();
  }
  return guard.allowed;
};

/**
 * @param {{
 *   name: string,            unique; namespaces the Redis keys
 *   version?: number,        bump when the cached shape changes: old keys are never read again
 *   freshMs: number,
 *   keepMs: number,
 *   missingMs?: number,
 *   maxEntries?: number,     for the in-memory fallback
 *   client?: import("ioredis").Redis | null,
 * }} options
 */
export function createSharedCache({ name, version = 1, freshMs, keepMs, missingMs = 60_000, maxEntries = 500, client = defaultClient }) {
  const counters = { hit: 0, stale: 0, miss: 0, negative: 0, fallback: 0, writeSkipped: 0, error: 0 };
  stats.set(name, counters);

  const memory = createTtlCache({ name, ttlMs: freshMs, maxEntries });
  const loading = new Map(); // key -> Promise: a burst of misses runs one load
  const prefix = `${KEY_PREFIX}${name}:v${version}:`;
  const ready = () => client?.status === "ready";

  const write = async (key, data) => {
    if (!writesAllowed(client)) return void (counters.writeSkipped += 1);
    try {
      const buffer = await encode(data, data === null ? missingMs : freshMs);
      if (buffer.length > MAX_VALUE_BYTES) return void (counters.writeSkipped += 1);
      await withTimeout(client.set(prefix + key, buffer, "PX", jitter(data === null ? missingMs : keepMs)));
    } catch {
      counters.error += 1;
    }
  };

  /** Runs `load` once per key at a time, caches what it returns, and returns it. */
  const loadOnce = (key, load) => {
    let pending = loading.get(key);
    if (!pending) {
      pending = (async () => {
        const data = (await load()) ?? null;
        await write(key, data);
        return data;
      })().finally(() => loading.delete(key));
      loading.set(key, pending);
    }
    return pending;
  };

  /** The decoded entry, or undefined on a miss, a timeout or an unreadable value. */
  const readEntries = async (keys) => {
    let buffers;
    try {
      buffers = await withTimeout(client.mgetBuffer(keys.map((k) => prefix + k)));
    } catch {
      counters.error += 1;
      return keys.map(() => undefined);
    }
    return Promise.all(
      buffers.map(async (buffer, i) => {
        if (!buffer) return undefined;
        try {
          return await decode(buffer);
        } catch {
          counters.error += 1;
          client.unlink(prefix + keys[i]).catch(() => {});
          return undefined;
        }
      }),
    );
  };

  const count = (entry) => {
    if (entry.data === null) counters.negative += 1;
    else if (entry.until < Date.now()) counters.stale += 1;
    else counters.hit += 1;
  };

  // Redis is down: the old per-process cache, null results included.
  const fromMemory = async (key, load) => {
    counters.fallback += 1;
    const hit = memory.get(key);
    if (hit !== undefined) return hit;
    const data = (await load()) ?? null;
    memory.set(key, data, data === null ? missingMs : freshMs);
    return data;
  };

  return {
    name,

    /**
     * The cached value, or what `load()` returns (null = doesn't exist), which is
     * then cached. A stale value is returned at once and refreshed in the background.
     * @template T
     * @param {string} key
     * @param {() => Promise<T | null>} load
     * @returns {Promise<T | null>}
     */
    async wrap(key, load) {
      if (!isCachingEnabled()) return (await load()) ?? null;
      if (!ready()) return fromMemory(key, load);

      const [entry] = await readEntries([key]);
      if (!entry) {
        counters.miss += 1;
        return loadOnce(key, load);
      }
      count(entry);
      if (entry.until < Date.now()) loadOnce(key, load).catch(() => {}); // the stale copy is served meanwhile
      return entry.data;
    },

    /**
     * Many ids in one Redis round trip. `loadMissing(ids)` gets only the ids not
     * cached (or stale) and returns the docs found; an id without a doc is cached as missing.
     * @template T
     * @param {string[]} ids
     * @param {(ids: string[]) => Promise<T[]>} loadMissing
     * @param {(doc: T) => string} idOf
     * @returns {Promise<Map<string, T>>} only the ids that exist
     */
    async getMany(ids, loadMissing, idOf) {
      const unique = [...new Set(ids.filter(Boolean))];
      const found = new Map();
      if (unique.length === 0) return found;

      const loadAndStore = async (missing, store) => {
        const docs = await loadMissing(missing);
        const byId = new Map(docs.map((d) => [idOf(d), d]));
        await Promise.all(missing.map((id) => store(id, byId.get(id) ?? null)));
        return byId;
      };

      if (!isCachingEnabled()) {
        for (const doc of await loadMissing(unique)) found.set(idOf(doc), doc);
        return found;
      }

      if (!ready()) {
        counters.fallback += 1;
        const missing = unique.filter((id) => memory.get(id) === undefined);
        if (missing.length)
          await loadAndStore(missing, (id, doc) => memory.set(id, doc, doc === null ? missingMs : freshMs));
        for (const id of unique) if (memory.get(id)) found.set(id, memory.get(id));
        return found;
      }

      const entries = await readEntries(unique);
      const missing = [];
      const stale = [];
      entries.forEach((entry, i) => {
        if (!entry) return void missing.push(unique[i]);
        count(entry);
        if (entry.data !== null) found.set(unique[i], entry.data);
        if (entry.until < Date.now()) stale.push(unique[i]);
      });
      counters.miss += missing.length;

      if (missing.length) {
        const byId = await loadAndStore(missing, write);
        for (const [id, doc] of byId) found.set(id, doc);
      }
      if (stale.length) loadAndStore(stale, write).catch(() => {}); // stale copies are served meanwhile
      return found;
    },

    async delete(key) {
      memory.delete(key);
      if (ready()) await withTimeout(client.unlink(prefix + key)).catch(() => {});
    },

    /** Forgets everything this process holds in memory (tests, and the fallback). */
    clearMemory: () => memory.clear(),
  };
}

/**
 * Removes every key of the named caches (all versions), for a separate process
 * (a seeder) that changed the data. SCAN + UNLINK, so a big keyspace never blocks Redis.
 * @param {import("ioredis").Redis} client
 * @param {string[]} names
 * @returns {Promise<number>} keys removed
 */
export const clearSharedCache = async (client, names) => {
  let removed = 0;
  for (const name of names) {
    let cursor = "0";
    do {
      const [next, keys] = await client.scan(cursor, "MATCH", `${KEY_PREFIX}${name}:*`, "COUNT", 500);
      if (keys.length) removed += await client.unlink(...keys);
      cursor = next;
    } while (cursor !== "0");
  }
  return removed;
};
