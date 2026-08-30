FROM node:20-alpine AS base
WORKDIR /app
# python3/make/g++ are required to compile bcrypt's native binding on
# Alpine (musl) — bcryptjs never needed this because it was pure JS,
# but it was also markedly slower under real login/signup volume since
# it can't offload hashing to libuv's thread pool the way bcrypt does.
RUN apk add --no-cache python3 make g++
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @puzzleforge/db exec prisma generate
RUN pnpm --filter @puzzleforge/api build
EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]
