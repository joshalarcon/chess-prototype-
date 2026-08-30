// Session issuance, refresh rotation, and logout — extracted out of
// the route file so it's independent of Fastify's request/reply
// objects and can be unit tested by calling functions directly.
import { prisma } from "../db";
import { Errors } from "../lib/errors";
import { userService } from "./userService";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshExpiry,
} from "../lib/tokens";

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: { id: string; username: string };
}

export const authService = {
  async register(email: string, username: string, password: string): Promise<Session> {
    const existing = await userService.findByEmailOrUsername(email, username);
    if (existing) throw Errors.conflict("Email or username already in use");

    const user = await userService.create(email, username, password);
    return this.issueSession(user.id, user.username);
  },

  async login(email: string, password: string): Promise<Session> {
    const user = await userService.verifyPassword(email, password);
    if (!user) throw Errors.unauthorized();
    return this.issueSession(user.id, user.username);
  },

  async refresh(refreshToken: string): Promise<Session> {
    let payload: { userId: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw Errors.unauthorized();
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!stored || stored.expiresAt < new Date()) throw Errors.unauthorized();

    const user = await userService.getPublicById(payload.userId).catch(() => null);
    if (!user) throw Errors.unauthorized();

    // Rotate: delete the presented token before issuing a new one so a
    // captured-and-replayed refresh token can only be used once.
    await prisma.refreshToken.delete({ where: { id: stored.id } });
    return this.issueSession(user.id, user.username);
  },

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    await prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(refreshToken) } });
  },

  async issueSession(userId: string, username: string): Promise<Session> {
    const accessToken = signAccessToken({ userId, username });
    const refreshToken = signRefreshToken({ userId });

    await prisma.refreshToken.create({
      data: { userId, tokenHash: hashToken(refreshToken), expiresAt: refreshExpiry() },
    });

    return { accessToken, refreshToken, user: { id: userId, username } };
  },

  // Expired refresh-token rows previously had no cleanup path at all —
  // a token that's issued and never refreshed sat in Postgres forever.
  // This is additive housekeeping, not a behavior change to any route.
  async purgeExpiredRefreshTokens(): Promise<number> {
    const result = await prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return result.count;
  },
};
