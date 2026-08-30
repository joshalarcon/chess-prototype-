import Redis from "ioredis";
import { config } from "./config";

export const redis = new Redis(config.REDIS_URL, {
  maxRetriesPerRequest: 3,
  // Keep trying to reconnect indefinitely with capped backoff, rather
  // than ioredis giving up after some number of attempts and requiring
  // a process restart to recover.
  retryStrategy: (attempt) => Math.min(attempt * 200, 5000),
});

// CRITICAL: ioredis is an EventEmitter. An 'error' event with no
// listener is not swallowed — Node re-throws it as an uncaught
// exception, which crashes the whole process, not just Redis-backed
// endpoints. This was the root cause of the outage: any transient
// Redis blip (restart, failover, network hiccup) took down the entire
// API, including routes that never touch Redis. This listener is the
// fix for that specific failure mode; the cache layer below is the fix
// for degrading gracefully once the process no longer crashes.
redis.on("error", (err) => {
  console.error("[redis] connection error (degrading to cache-miss behavior):", err.message);
});
