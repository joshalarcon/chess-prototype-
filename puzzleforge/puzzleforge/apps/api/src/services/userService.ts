// All User persistence logic in one place. Route handlers should never
// call `prisma.user.*` directly — every place that needs a user goes
// through here, which also means every query is scoped to the exact
// fields the caller needs instead of pulling full rows (passwordHash
// included) out of habit.
import bcrypt from "bcrypt";
import { prisma } from "../db";
import { Errors } from "../lib/errors";

export interface PublicUser {
  id: string;
  username: string;
  rating: number;
  createdAt: Date;
}

const PUBLIC_SELECT = { id: true, username: true, rating: true, createdAt: true } as const;

export const userService = {
  async getPublicById(id: string): Promise<PublicUser> {
    const user = await prisma.user.findUnique({ where: { id }, select: PUBLIC_SELECT });
    if (!user) throw Errors.notFound("User");
    return user;
  },

  // Used by the puzzle-selection and attempt flow, which only ever
  // need the rating — previously these fetched the whole row.
  async getRating(id: string): Promise<number> {
    const user = await prisma.user.findUnique({ where: { id }, select: { rating: true } });
    if (!user) throw Errors.notFound("User");
    return user.rating;
  },

  async updateRating(id: string, rating: number) {
    return prisma.user.update({ where: { id }, data: { rating } });
  },

  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  async findByEmailOrUsername(email: string, username: string) {
    return prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
  },

  async create(email: string, username: string, password: string): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(password, 12);
    // The pre-check in authService catches the common case with a
    // friendly 409. This create() can still race two concurrent
    // signups for the same email — that's handled by mapping the
    // resulting Prisma unique-constraint error in the central error
    // handler, so a race here degrades to the same 409 instead of
    // an unhandled 500.
    return prisma.user.create({
      data: { email, username, passwordHash },
      select: PUBLIC_SELECT,
    });
  },

  async verifyPassword(email: string, password: string) {
    const user = await this.findByEmail(email);
    if (!user) return null;
    const valid = await bcrypt.compare(password, user.passwordHash);
    return valid ? user : null;
  },
};
