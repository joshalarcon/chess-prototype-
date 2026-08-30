import { prisma } from "../db";
import { Errors } from "../lib/errors";
import { userService } from "./userService";
import { updateRating } from "../lib/elo";
import { withCache, cacheKey } from "../lib/cache";
import type { AttemptSubmitInput, AttemptResult } from "@puzzleforge/shared";

const CANDIDATE_POOL_SIZE = 200;
const RATING_WINDOW = 150;
const CANDIDATE_CACHE_TTL_SECONDS = 300;
// Puzzle content (fen/solution/themes) has no edit path in this MVP, so
// it's effectively immutable once seeded — a long TTL is safe. If an
// admin edit endpoint is added later, that endpoint must invalidate
// `puzzle:<id>` explicitly rather than waiting out the TTL.
const PUZZLE_CACHE_TTL_SECONDS = 3600;

export const puzzleService = {
  // Personalized selection: pick something within ~150 rating points of
  // the user (1200 default for anonymous visitors).
  async getNextForUser(userId: string | null) {
    const targetRating = userId ? await userService.getRating(userId) : 1200;
    const bucket = Math.round(targetRating / 100) * 100;

    const candidateIds = await withCache(
      cacheKey(`puzzles:bucket:${bucket}`),
      CANDIDATE_CACHE_TTL_SECONDS,
      async () => {
        const candidates = await prisma.puzzle.findMany({
          where: { rating: { gte: bucket - RATING_WINDOW, lte: bucket + RATING_WINDOW } },
          select: { id: true },
          take: CANDIDATE_POOL_SIZE,
        });
        return candidates.map((c) => c.id);
      }
    );

    if (candidateIds.length === 0) throw Errors.notFound("Puzzle");
    const id = candidateIds[Math.floor(Math.random() * candidateIds.length)];
    return this.getById(id);
  },

  // Previously a bare Postgres read on every call. This is the
  // highest-traffic read in the app (every /puzzles/next resolves to
  // one of these), so the full row — including the `solution` JSON —
  // is now cached per ID instead of re-fetched every time.
  async getById(id: string) {
    return withCache(cacheKey(`puzzle:${id}`), PUZZLE_CACHE_TTL_SECONDS, async () => {
      const puzzle = await prisma.puzzle.findUnique({ where: { id } });
      if (!puzzle) throw Errors.notFound("Puzzle");
      return puzzle;
    });
  },

  // Lean lookup for the one field the attempt/rating flow actually
  // needs. Avoids pulling and JSON-parsing the solution blob just to
  // read a single integer on every solve.
  async getRating(id: string): Promise<number> {
    const puzzle = await prisma.puzzle.findUnique({ where: { id }, select: { rating: true } });
    if (!puzzle) throw Errors.notFound("Puzzle");
    return puzzle.rating;
  },

  async recordAttempt(
    userId: string,
    puzzleId: string,
    input: AttemptSubmitInput
  ): Promise<AttemptResult> {
    const [ratingBefore, puzzleRating] = await Promise.all([
      userService.getRating(userId),
      this.getRating(puzzleId),
    ]);

    const ratingAfter = updateRating(ratingBefore, puzzleRating, input.success);

    await prisma.$transaction([
      prisma.attempt.create({
        data: {
          userId,
          puzzleId,
          success: input.success,
          timeMs: input.timeMs,
          ratingBefore,
          ratingAfter,
        },
      }),
      prisma.user.update({ where: { id: userId }, data: { rating: ratingAfter } }),
    ]);

    return { success: input.success, ratingBefore, ratingAfter, delta: ratingAfter - ratingBefore };
  },
};
