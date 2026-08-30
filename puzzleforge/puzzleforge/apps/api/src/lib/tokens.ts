// Token creation and hashing live here, isolated from any HTTP or DB
// concern, so they're trivially unit-testable and have exactly one
// place to change if the signing algorithm or cookie name ever changes.
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { config } from "../config";

export interface AccessTokenPayload {
  userId: string;
  username: string;
}

export const REFRESH_COOKIE = "pf_refresh";
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.JWT_ACCESS_SECRET, { expiresIn: "15m" });
}

export function signRefreshToken(payload: { userId: string }): string {
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, { expiresIn: "30d" });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, config.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): { userId: string } {
  return jwt.verify(token, config.JWT_REFRESH_SECRET) as { userId: string };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_TTL_MS);
}

// Reads "Bearer <token>" out of an Authorization header, or null.
export function extractBearerToken(header: string | undefined): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length);
}
