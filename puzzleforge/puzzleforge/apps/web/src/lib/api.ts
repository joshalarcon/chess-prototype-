// Thin, typed fetch wrapper. Centralizing this means auth-header
// injection, error normalization, and the base URL only exist in one
// place — every hook and component calls through here.
import type { Puzzle, AttemptSubmitInput, AttemptResult, UserPublic } from "@puzzleforge/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include", // send the httpOnly refresh cookie
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? "Request failed");
  }
  return res.json();
}

export const api = {
  register: (input: { email: string; username: string; password: string }) =>
    request<{ accessToken: string; user: UserPublic }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  login: (input: { email: string; password: string }) =>
    request<{ accessToken: string; user: UserPublic }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request<UserPublic>("/users/me"),
  nextPuzzle: () => request<Puzzle>("/puzzles/next"),
  submitAttempt: (puzzleId: string, input: AttemptSubmitInput) =>
    request<AttemptResult>(`/puzzles/${puzzleId}/attempt`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  leaderboard: () => request<UserPublic[]>("/leaderboard"),
};
