"use client";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { Move, Puzzle } from "@puzzleforge/shared";

const PIECE_UNICODE: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

function parseFen(fen: string): Record<string, string> {
  const board: Record<string, string> = {};
  const ranks = fen.split(" ")[0].split("/");
  ranks.forEach((rankStr, r) => {
    let file = 0;
    const rankNum = 8 - r;
    for (const ch of rankStr) {
      if (/\d/.test(ch)) file += parseInt(ch, 10);
      else {
        board[String.fromCharCode(97 + file) + rankNum] = ch;
        file++;
      }
    }
  });
  return board;
}

const isWhite = (p: string) => p === p.toUpperCase();

// Extracted so React.memo can actually do its job: with the old inline
// `.map()` rendering everything inside one component, any state change
// in Board re-rendered all 64 squares. Square only takes primitive,
// shallow-comparable props (no inline closures — see the delegated
// click handler on the grid below), so a move that changes 2 squares
// now only re-renders those 2.
const Square = memo(function Square({
  sq,
  piece,
  light,
  selected,
}: {
  sq: string;
  piece: string | undefined;
  light: boolean;
  selected: boolean;
}) {
  return (
    <div
      data-sq={sq}
      className={`relative flex items-center justify-center text-3xl cursor-pointer select-none
        ${light ? "bg-square-light" : "bg-square-dark"}
        ${selected ? "!bg-[#d9b25c]" : ""}`}
    >
      {piece && (
        <span className={isWhite(piece) ? "text-[#fbf6ea]" : "text-[#241a13]"}>
          {PIECE_UNICODE[piece]}
        </span>
      )}
    </div>
  );
});

export function Board({
  puzzle,
  onSolved,
}: {
  puzzle: Puzzle;
  onSolved: (timeMs: number) => void;
}) {
  const [board, setBoard] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [awaitingUser, setAwaitingUser] = useState(true);
  const [status, setStatus] = useState("Find the mate in two.");
  const [startedAt] = useState(() => Date.now());
  const flipped = puzzle.solution[0]?.color === "b";

  // The forced-reply move fires after a 550ms delay. If the puzzle
  // changes (or the component unmounts) before that timer fires, the
  // old timeout must not be allowed to mutate state for a puzzle
  // that's no longer showing — that was previously unguarded and could
  // corrupt the board with a move from the puzzle the user just left.
  const replyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearPendingReply() {
    if (replyTimeout.current) {
      clearTimeout(replyTimeout.current);
      replyTimeout.current = null;
    }
  }

  useEffect(() => {
    clearPendingReply();
    setBoard(parseFen(puzzle.fen));
    setStep(0);
    setSelected(null);
    setAwaitingUser(true);
    setStatus(`${puzzle.solution[0]?.color === "w" ? "White" : "Black"} to move.`);
    return clearPendingReply;
  }, [puzzle]);

  function playMove(move: Move, nextBoard: Record<string, string>) {
    nextBoard[move.to] = nextBoard[move.from];
    delete nextBoard[move.from];
    setBoard({ ...nextBoard });
  }

  // A single stable handler for the whole grid instead of a new closure
  // per square per render (previously `onClick={() => handleClick(sq)}`
  // on all 64 squares, reallocated every render).
  const handleBoardClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-sq]");
      const sq = target?.dataset.sq;
      if (!sq || !awaitingUser) return;

      const move = puzzle.solution[step];

      if (selected) {
        if (sq === selected) { setSelected(null); return; }
        if (sq === move.to && selected === move.from) {
          const next = { ...board };
          playMove(move, next);
          setSelected(null);

          const nextStep = step + 1;
          if (nextStep >= puzzle.solution.length) {
            setStatus("Mate! Puzzle solved.");
            setAwaitingUser(false);
            onSolved(Date.now() - startedAt);
            return;
          }

          const reply = puzzle.solution[nextStep];
          if (reply.color !== puzzle.solution[0].color) {
            setAwaitingUser(false);
            setStatus("Forced reply…");
            clearPendingReply();
            replyTimeout.current = setTimeout(() => {
              replyTimeout.current = null;
              const afterReply = { ...next };
              playMove(reply, afterReply);
              const finalStep = nextStep + 1;
              setStep(finalStep);
              if (finalStep >= puzzle.solution.length) {
                setStatus("Mate! Puzzle solved.");
                onSolved(Date.now() - startedAt);
              } else {
                setAwaitingUser(true);
                setStatus("Your move — find the finish.");
              }
            }, 550);
          } else {
            setStep(nextStep);
            setStatus("Nicely spotted. Keep going.");
          }
        } else {
          setStatus("That doesn't solve it — try again.");
          setSelected(null);
        }
      } else {
        const piece = board[sq];
        if (piece && isWhite(piece) === (move.color === "w")) setSelected(sq);
      }
    },
    [awaitingUser, selected, step, board, puzzle, startedAt, onSolved]
  );

  const files = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const ranks = flipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded bg-gradient-to-br from-walnut-light to-walnut p-4 shadow-2xl ring-1 ring-brass/30">
        <div
          onClick={handleBoardClick}
          className="grid grid-cols-8 grid-rows-8 w-[min(88vw,440px)] h-[min(88vw,440px)] ring-2 ring-brass overflow-hidden"
        >
          {ranks.map((r) =>
            files.map((f) => {
              const sq = String.fromCharCode(97 + f) + (r + 1);
              return (
                <Square
                  key={sq}
                  sq={sq}
                  piece={board[sq]}
                  light={(r + f) % 2 === 1}
                  selected={selected === sq}
                />
              );
            })
          )}
        </div>
      </div>
      <p className="font-mono text-sm text-brass-bright">{status}</p>
    </div>
  );
}
