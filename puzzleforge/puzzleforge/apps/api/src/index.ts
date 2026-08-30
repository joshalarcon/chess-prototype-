import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { config } from "./config";
import { ApiError } from "./lib/errors";
import { authService } from "./services/authService";
import { healthRoutes } from "./routes/health";
import { authRoutes } from "./routes/auth";
import { puzzleRoutes } from "./routes/puzzles";
import { leaderboardRoutes } from "./routes/leaderboard";

const REFRESH_TOKEN_CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // hourly

async function main() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: config.CORS_ORIGIN, credentials: true });
  await app.register(cookie);
  await app.register(sensible);

  // Global rate limit as a baseline DoS guard. Auth endpoints get a
  // tighter limit below to slow down credential-stuffing attempts.
  await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });

  app.register(async (scoped) => {
    await scoped.register(rateLimit, { max: 10, timeWindow: "1 minute" });
    await authRoutes(scoped);
  });

  await healthRoutes(app);
  await puzzleRoutes(app);
  await leaderboardRoutes(app);

  // Central error handler.
  //   ApiError    -> the clean HTTP status/message it was constructed with
  //   ZodError    -> 400 with field-level validation issues
  //   Prisma P2002 (unique constraint) -> 409, so a race like two
  //     concurrent registrations for the same email degrades to the
  //     same friendly conflict response as the pre-check, instead of
  //     an unhandled 500 with a stack trace as the only signal
  //   anything else -> 500, logged, no internals leaked to the client
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ApiError) {
      return reply.status(err.statusCode).send({ error: err.message });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({ error: "Validation failed", issues: err.issues });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return reply.status(409).send({ error: "That value is already in use" });
    }
    app.log.error(err);
    return reply.status(500).send({ error: "Internal server error" });
  });

  // Housekeeping: expired refresh-token rows previously had no cleanup
  // path and would accumulate forever. This runs in-process for the
  // MVP; move it to a scheduled job (e.g. a cron-triggered Lambda or a
  // BullMQ repeatable job) once there's more than one API replica, so
  // it doesn't run redundantly on every instance.
  setInterval(() => {
    authService.purgeExpiredRefreshTokens().catch((err) => app.log.error(err));
  }, REFRESH_TOKEN_CLEANUP_INTERVAL_MS);

  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  app.log.info(`API listening on :${config.PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
