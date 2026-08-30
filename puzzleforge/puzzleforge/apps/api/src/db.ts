import { PrismaClient } from "@prisma/client";

// Singleton Prisma client. In dev, Node's module cache + hot reload can
// otherwise spawn a new connection pool on every file change and exhaust
// Postgres connections — this pattern avoids that.
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma = global.__prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") global.__prisma = prisma;
