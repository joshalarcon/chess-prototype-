import type { FastifyInstance } from "fastify";
import { leaderboardService } from "../services/leaderboardService";

export async function leaderboardRoutes(app: FastifyInstance) {
  app.get("/leaderboard", async (_req, reply) => {
    // Matches the 30s Redis TTL in leaderboardService — a CDN or browser
    // can now serve this without reaching the origin at all for that
    // window, instead of every request paying at least a Redis round trip.
    reply.header("Cache-Control", "public, max-age=30");
    return leaderboardService.getTop();
  });
}
