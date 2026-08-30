import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// The six verified mate-in-two puzzles from the club session, now
// seeded as real rows instead of a hardcoded frontend array.
const PUZZLES = [
  {
    fen: "r4r1k/qp3pNp/p2P1B2/2p5/P7/8/1P1n2PP/4R1K1 w - - 1 0",
    rating: 1200,
    themes: ["mateIn2", "knight"],
    source: "F2united vs schikin, lichess (1817)",
    solution: [
      { from: "g7", to: "f5", san: "Nf5+", color: "w" },
      { from: "h8", to: "g8", san: "Kg8", color: "b" },
      { from: "f5", to: "h6", san: "Nh6#", color: "w" },
    ],
  },
  {
    fen: "r2qr1k1/pp3pb1/2n3p1/1N4n1/1P2p2Q/P3p3/1B1P1PP1/R3K2R w KQ - 1 0",
    rating: 1300,
    themes: ["mateIn2", "sacrifice"],
    source: "notone vs Kutsuki, lichess (1837)",
    solution: [
      { from: "h4", to: "h8", san: "Qh8+", color: "w" },
      { from: "g7", to: "h8", san: "Bxh8", color: "b" },
      { from: "h1", to: "h8", san: "Rxh8#", color: "w" },
    ],
  },
  {
    fen: "r5k1/2QR4/p3p1p1/1p2p3/4P2p/5r1P/PPP2qPK/R7 b - - 0 1",
    rating: 1250,
    themes: ["mateIn2", "sacrifice"],
    source: "milanchezza vs yowenilyan, lichess (1822)",
    solution: [
      { from: "f3", to: "h3", san: "Rxh3+", color: "b" },
      { from: "h2", to: "h3", san: "Kxh3", color: "w" },
      { from: "f2", to: "g3", san: "Qg3#", color: "b" },
    ],
  },
  {
    fen: "5Q2/8/4p1kp/1p1bP3/p5KP/P1r5/8/8 b - - 0 1",
    rating: 1280,
    themes: ["mateIn2", "pawn"],
    source: "MohsenHagh vs HANIG2016, lichess (1829)",
    solution: [
      { from: "h6", to: "h5", san: "h5+", color: "b" },
      { from: "g4", to: "f4", san: "Kf4", color: "w" },
      { from: "c3", to: "f3", san: "Rf3#", color: "b" },
    ],
  },
  {
    fen: "8/3Q2pp/5pk1/8/P2b4/3q3P/6P1/2B4K w - - 1 0",
    rating: 1350,
    themes: ["mateIn2", "pawn"],
    source: "Speed_Force vs FM hirnloserverlierer, lichess (1841)",
    solution: [
      { from: "d7", to: "e8", san: "Qe8+", color: "w" },
      { from: "g6", to: "f5", san: "Kf5", color: "b" },
      { from: "g2", to: "g4", san: "g4#", color: "w" },
    ],
  },
  {
    fen: "3qk2r/1p2n2p/2b2pp1/p1b1N2Q/2B5/P1n1P3/5PPP/R1B3K1 w k - 1 0",
    rating: 1400,
    themes: ["mateIn2", "bishop"],
    source: "Zukol vs ApesTutoring, lichess (1848)",
    solution: [
      { from: "c4", to: "f7", san: "Bf7+", color: "w" },
      { from: "e8", to: "f8", san: "Kf8", color: "b" },
      { from: "h5", to: "h6", san: "Qh6#", color: "w" },
    ],
  },
];

async function main() {
  for (const p of PUZZLES) {
    await prisma.puzzle.create({ data: p as any });
  }
  console.log(`Seeded ${PUZZLES.length} puzzles.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
