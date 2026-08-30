# PuzzleForge

Production-shaped MVP for a rated chess puzzle platform: Next.js frontend,
Fastify API, PostgreSQL + Prisma, Redis for caching/leaderboards.

## Run locally

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm install
docker compose up -d postgres redis
pnpm --filter @puzzleforge/db exec prisma migrate dev --name init
pnpm --filter @puzzleforge/db exec prisma db seed
pnpm dev   # runs web (:3000) and api (:4000) together
```

## What's real vs. what's a stub

Implemented for real: registration/login with bcrypt + rotating JWT
refresh tokens, Elo-style puzzle rating updates, cached puzzle
selection and leaderboard, a working solve-a-puzzle flow end to end,
central error handling, per-route rate limiting.

Deliberately left as extension points (called out in code comments):
puzzle-rating adjustment (currently only the user's rating moves),
email verification, club features (schema exists, no routes yet),
WebSocket live leaderboard updates.

## How this scales past the MVP

**API tier** — stateless Fastify behind a load balancer. No sticky
sessions, so scaling is "add replicas." Auth state is JWT + a
short-lived Redis-free design; the only server-side session data is
the refresh-token table, which is a keyed lookup, not a memory store.

**Database** — Postgres primary for writes, read replicas for
leaderboard/profile reads once QPS demands it. `Attempt` is the
highest-write table; partition it by month once it's tens of millions
of rows, and roll old partitions into a warehouse (BigQuery/Snowflake)
for analytics instead of querying prod.

**Cache** — Redis holds the puzzle-selection candidate lists and the
leaderboard snapshot so the hot path never round-trips to Postgres on
every request. The leaderboard route comments show the next step:
replace the SQL `ORDER BY` with a Redis sorted set (`ZADD` on every
rating change) for O(log N) reads at any scale.

**Background work** — nothing in this MVP needs a queue yet, but
email sending, rating-decay jobs, and analytics rollups belong in
BullMQ workers, not the request path, the moment they show up.

**Static assets** — Next.js `output: "standalone"` produces a small
Docker image; put Cloudflare or another CDN in front of it for edge
caching and DDoS absorption.

**Observability** — Fastify's built-in `pino` logger emits structured
JSON; ship it to a log aggregator (Axiom, Datadog, etc.) and add a
`/health` check (already implemented) to your load balancer and
uptime monitor.
