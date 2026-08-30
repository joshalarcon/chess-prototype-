"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function LeaderboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: api.leaderboard,
    // Matches the server's own cache window (30s Redis TTL, and now a
    // matching Cache-Control header). Without this, TanStack Query's
    // default staleTime of 0 re-fetches on every mount/focus even
    // though the server would just hand back the same cached payload —
    // this skips that round trip entirely for 30s at a time.
    staleTime: 30_000,
  });

  return (
    <main className="max-w-xl mx-auto px-6 py-16">
      <h1 className="font-display text-3xl font-semibold mb-8">Leaderboard</h1>
      {isLoading && <p className="text-parchment-dim">Loading…</p>}
      <ol className="flex flex-col gap-2 font-mono text-sm">
        {data?.map((u, i) => (
          <li key={u.id} className="flex justify-between border-b border-white/10 py-2">
            <span>{i + 1}. {u.username}</span>
            <span className="text-brass-bright">{u.rating}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
