import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-24 text-center">
      <p className="font-mono text-xs tracking-[0.3em] text-brass uppercase mb-3">
        Rated tactics training
      </p>
      <h1 className="font-display text-5xl font-semibold mb-4">PuzzleForge</h1>
      <p className="text-parchment-dim mb-10">
        Solve mate-in-two puzzles pulled from real rated games. Your rating adjusts
        after every attempt — just like the puzzle rating on a real chess site.
      </p>
      <Link
        href="/play"
        className="inline-block bg-brass text-walnut-dark font-semibold px-6 py-3 rounded hover:bg-brass-bright transition"
      >
        Start solving →
      </Link>
    </main>
  );
}
