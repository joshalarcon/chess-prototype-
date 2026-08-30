import { redis } from "../redis";

// Every cached payload is namespaced with a version. Bump CACHE_VERSION
// on any deploy that changes what a cached JSON blob looks like
// (new/renamed fields, different shape) so old entries are simply
// never read as a different type instead of requiring a manual flush.
const CACHE_VERSION = "v1";
export const cacheKey = (name: string) => `${CACHE_VERSION}:${name}`;

function warnCacheFailure(op: "read" | "parse" | "write", key: string, err: unknown) {
  console.warn(`[cache] ${op} failed for "${key}", degrading to direct fetch:`, err);
}

// Single-flight de-duplication: if N concurrent requests miss the cache
// for the same key at the same moment (guaranteed to happen the instant
// a hot key like leaderboard:top50 expires under real traffic, and
// *especially* likely right after a Redis outage when every key on
// every replica is cold at once), only the first caller's `compute()`
// actually runs. Every other caller for that key awaits the same
// in-flight promise instead of independently hitting Postgres. This
// collapses what used to be an N-query stampede per replica into
// exactly one query per replica per miss.
const inFlight = new Map<string, Promise<unknown>>();

function computeOnce<T>(key: string, compute: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = compute().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

// Cache-aside helper, now resilient by construction: Redis is treated
// purely as a performance optimization. Any failure to read, parse, or
// write it — connection error, timeout, or a corrupted/truncated value
// from an eviction — degrades to fetching the real answer directly.
// It never fails the request and never crashes the process.
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  compute: () => Promise<T>
): Promise<T> {
  try {
    const cached = await redis.get(key);
    if (cached) {
      try {
        return JSON.parse(cached) as T;
      } catch (err) {
        warnCacheFailure("parse", key, err); // corrupted entry — fall through and recompute
      }
    }
  } catch (err) {
    warnCacheFailure("read", key, err); // Redis down/slow — fall through and recompute
  }

  const value = await computeOnce(key, compute);

  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (err) {
    warnCacheFailure("write", key, err); // the request still succeeds; it just won't be cached this time
  }

  return value;
}
