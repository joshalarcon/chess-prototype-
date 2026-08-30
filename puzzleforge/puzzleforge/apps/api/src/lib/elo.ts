// Puzzle-rating update, same family of formula chess.com/lichess use for
// puzzle ratings: an Elo expectation curve with a fixed K-factor.
// Kept in its own pure module so it's trivially unit-testable.
const K = 24;

export function expectedScore(userRating: number, puzzleRating: number): number {
  return 1 / (1 + Math.pow(10, (puzzleRating - userRating) / 400));
}

export function updateRating(
  userRating: number,
  puzzleRating: number,
  solved: boolean
): number {
  const expected = expectedScore(userRating, puzzleRating);
  const score = solved ? 1 : 0;
  return Math.round(userRating + K * (score - expected));
}
