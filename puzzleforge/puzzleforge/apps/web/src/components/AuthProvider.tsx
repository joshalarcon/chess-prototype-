"use client";
import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import type { UserPublic } from "@puzzleforge/shared";
import { api, setAccessToken } from "@/lib/api";

interface AuthCtx {
  user: UserPublic | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setAccessToken(res.accessToken);
    setUser(res.user as UserPublic);
  }, []);

  const register = useCallback(async (email: string, username: string, password: string) => {
    const res = await api.register({ email, username, password });
    setAccessToken(res.accessToken);
    setUser(res.user as UserPublic);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setAccessToken(null);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
