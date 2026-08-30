FROM node:20-alpine AS base
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @puzzleforge/web build
EXPOSE 3000
CMD ["node", "apps/web/.next/standalone/apps/web/server.js"]
