import type { FastifyInstance } from "fastify";
import { prisma } from "../db";
import { redis } from "../redis";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async () => {
    const [dbOk, redisOk] = await Promise.all([
      prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
      redis.ping().then(() => true).catch(() => false),
    ]);
    return { status: dbOk && redisOk ? "ok" : "degraded", db: dbOk, redis: redisOk };
  });
}
