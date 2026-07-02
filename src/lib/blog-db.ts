/**
 * Blog CMS — Prisma client singleton for the landing site.
 *
 * DATABASE_URL must be set in .env:
 *   SQLite  → file:./blog.db
 *   Postgres → postgresql://user:pass@host:5432/landing
 */
import { PrismaClient } from '../generated/prisma';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === 'development' ? ['error'] : [] });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
