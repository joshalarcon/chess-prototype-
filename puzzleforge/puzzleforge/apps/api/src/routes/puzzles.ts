import type { FastifyInstance } from "fastify";
import { AttemptSubmitInput } from "@puzzleforge/shared";
import { puzzleService } from "../services/puzzleService";
import { requireAuth, optionalAuth } from "../plugins/auth";

export async function puzzleRoutes(app: FastifyInstance) {
  app.get("/puzzles/next", { preHandler: optionalAuth }, async (req) => {
    return puzzleService.getNextForUser(req.user?.userId ?? null);
  });

  app.get("/puzzles/:id", async (req) => {
    const { id } = req.params as { id: string };
    return puzzleService.getById(id);
  });

  app.post("/puzzles/:id/attempt", { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const body = AttemptSubmitInput.parse(req.body);
    return puzzleService.recordAttempt(req.user!.userId, id, body);
  });
}
