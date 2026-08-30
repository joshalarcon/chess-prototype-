import type { FastifyReply, FastifyRequest } from "fastify";
import { Errors } from "../lib/errors";
import { extractBearerToken, verifyAccessToken, type AccessTokenPayload } from "../lib/tokens";

export type { AccessTokenPayload };

declare module "fastify" {
  interface FastifyRequest {
    user?: AccessTokenPayload;
  }
}

// requireAuth and optionalAuth previously duplicated the same
// "extract Bearer token, verify JWT" logic — one throwing on failure,
// one swallowing it. That's now a single shared parse step; the two
// preHandlers only differ in what they do when it fails.
function tryAuthenticate(req: FastifyRequest): AccessTokenPayload | null {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;
  try {
    return verifyAccessToken(token);
  } catch {
    return null;
  }
}

// preHandler that requires a valid access token.
export async function requireAuth(req: FastifyRequest, _reply: FastifyReply) {
  const user = tryAuthenticate(req);
  if (!user) throw Errors.unauthorized();
  req.user = user;
}

// Best-effort auth: attaches req.user if a valid token is present, but
// never rejects the request. Used for endpoints that personalize for
// logged-in users but still work for anonymous visitors.
export async function optionalAuth(req: FastifyRequest, _reply: FastifyReply) {
  const user = tryAuthenticate(req);
  if (user) req.user = user;
}
