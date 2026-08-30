import type { FastifyInstance, FastifyReply } from "fastify";
import { RegisterInput, LoginInput } from "@puzzleforge/shared";
import { authService, type Session } from "../services/authService";
import { userService } from "../services/userService";
import { requireAuth } from "../plugins/auth";
import { Errors } from "../lib/errors";
import { REFRESH_COOKIE } from "../lib/tokens";

const REFRESH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function setSessionCookie(reply: FastifyReply, session: Session) {
  reply.setCookie(REFRESH_COOKIE, session.refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE_SECONDS,
  });
  return { accessToken: session.accessToken, user: session.user };
}

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/register", async (req, reply) => {
    const body = RegisterInput.parse(req.body);
    const session = await authService.register(body.email, body.username, body.password);
    return setSessionCookie(reply, session);
  });

  app.post("/auth/login", async (req, reply) => {
    const body = LoginInput.parse(req.body);
    const session = await authService.login(body.email, body.password);
    return setSessionCookie(reply, session);
  });

  app.post("/auth/refresh", async (req, reply) => {
    const token = req.cookies[REFRESH_COOKIE];
    if (!token) throw Errors.unauthorized();
    const session = await authService.refresh(token);
    return setSessionCookie(reply, session);
  });

  app.post("/auth/logout", async (req, reply) => {
    await authService.logout(req.cookies[REFRESH_COOKIE]);
    reply.clearCookie(REFRESH_COOKIE, { path: "/" });
    return { ok: true };
  });

  app.get("/users/me", { preHandler: requireAuth }, async (req) => {
    return userService.getPublicById(req.user!.userId);
  });
}
