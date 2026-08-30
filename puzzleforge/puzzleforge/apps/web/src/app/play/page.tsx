"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Board } from "@/components/Board";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

export default function PlayPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: puzzle, isLoading, error } = useQuery({
    queryKey: ["puzzle", "next"],
    queryFn: api.nextPuzzle,
    // The puzzle on screen should only ever change when the user
    // explicitly asks for the next one (see nextPuzzle() below), never
    // silently underneath them. Without this, TanStack Query's default
    // refetchOnWindowFocus re-fetches /puzzles/next on every tab
    // switch — an unnecessary request multiplied across every user.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const submit = useMutation({
    mutationFn: (vars: { puzzleId: string; timeMs: number }) =>
      api.submitAttempt(vars.puzzleId, { success: true, timeMs: vars.timeMs }),
  });

  function handleSolved(timeMs: number) {
    if (puzzle && user) submit.mutate({ puzzleId: puzzle.id, timeMs });
  }

  function nextPuzzle() {
    qc.invalidateQueries({ queryKey: ["puzzle", "next"] });
  }

  if (isLoading) return <Centered>Loading puzzle…</Centered>;
  if (error || !puzzle) return <Centered>Couldn't load a puzzle. Try refreshing.</Centered>;

  return (
    <main className="max-w-3xl mx-auto px-6 py-16 flex flex-col items-center gap-6">
      <h1 className="font-display text-2xl font-semibold">
        {puzzle.solution[0].color === "w" ? "White" : "Black"} to move
      </h1>
      <Board puzzle={puzzle} onSolved={handleSolved} />
      {submit.data && (
        <p className="font-mono text-sm text-success">
          Rating {submit.data.ratingBefore} → {submit.data.ratingAfter} ({submit.data.delta >= 0 ? "+" : ""}{submit.data.delta})
        </p>
      )}
      <button
        onClick={nextPuzzle}
        className="bg-brass text-walnut-dark font-semibold px-5 py-2 rounded hover:bg-brass-bright transition"
      >
        Next puzzle →
      </button>
      {!user && (
        <p className="text-parchment-dim text-sm">
          Log in to save your rating between sessions.
        </p>
      )}
    </main>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="flex items-center justify-center min-h-[60vh] text-parchment-dim">{children}</main>;
}
