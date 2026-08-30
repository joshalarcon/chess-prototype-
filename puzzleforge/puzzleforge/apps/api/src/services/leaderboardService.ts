import { prisma } from "../db";
import { withCache, cacheKey } from "../lib/cache";

const LEADERBOARD_SIZE = 50;
const LEADERBOARD_CACHE_TTL_SECONDS = 30;

export const leaderboardService = {
  // Cached for 30s so a shared link hammering this endpoint doesn't
  // translate 1:1 into Postgres load. At real scale, replace the
  // `ORDER BY` with a Redis sorted set (ZADD on every rating change,
  // ZREVRANGE here) for O(log N) reads with no DB hit at all.
  async getTop() {
    return withCache(cacheKey("leaderboard:top50"), LEADERBOARD_CACHE_TTL_SECONDS, () =>
      prisma.user.findMany({
        orderBy: { rating: "desc" },
        take: LEADERBOARD_SIZE,
        select: { id: true, username: true, rating: true, createdAt: true },
      })
    );
  },
};
