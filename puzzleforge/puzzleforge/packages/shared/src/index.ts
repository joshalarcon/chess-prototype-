import { z } from "zod";

// ---- Chess primitives ----
export const MoveSchema = z.object({
  from: z.string(),
  to: z.string(),
  san: z.string(),
  color: z.enum(["w", "b"]),
});
export type Move = z.infer<typeof MoveSchema>;

export const PuzzleSchema = z.object({
  id: z.string(),
  fen: z.string(),
  solution: z.array(MoveSchema),
  rating: z.number(),
  themes: z.array(z.string()),
});
export type Puzzle = z.infer<typeof PuzzleSchema>;

// ---- Auth ----
export const RegisterInput = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8),
});
export type RegisterInput = z.infer<typeof RegisterInput>;

export const LoginInput = z.object({
  email: z.string().email(),
  password: z.string(),
});
export type LoginInput = z.infer<typeof LoginInput>;

// ---- Attempts ----
export const AttemptSubmitInput = z.object({
  success: z.boolean(),
  timeMs: z.number().int().positive(),
});
export type AttemptSubmitInput = z.infer<typeof AttemptSubmitInput>;

export const AttemptResult = z.object({
  success: z.boolean(),
  ratingBefore: z.number(),
  ratingAfter: z.number(),
  delta: z.number(),
});
export type AttemptResult = z.infer<typeof AttemptResult>;

export const UserPublic = z.object({
  id: z.string(),
  username: z.string(),
  rating: z.number(),
  createdAt: z.string(),
});
export type UserPublic = z.infer<typeof UserPublic>;
