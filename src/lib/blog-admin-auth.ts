/**
 * Blog admin authentication helpers.
 *
 * Simple password-based auth for the /admin/blog panel.
 * Set BLOG_ADMIN_PASSWORD in landing .env — no user table needed.
 *
 * Session cookie: blog_admin_session (HttpOnly, 7-day, signed with BLOG_ADMIN_SECRET)
 */
import { NextRequest } from 'next/server';
import { createHmac, randomBytes } from 'crypto';
import { prisma } from './blog-db';

const COOKIE_NAME = 'blog_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret(): string {
  const s = process.env.BLOG_ADMIN_SECRET;
  if (!s) throw new Error('BLOG_ADMIN_SECRET is not set in landing .env');
  return s;
}

export function signToken(raw: string): string {
  return createHmac('sha256', getSecret()).update(raw).digest('hex');
}

export async function createAdminSession(): Promise<string> {
  const raw = randomBytes(32).toString('hex');
  const signed = `${raw}.${signToken(raw)}`;
  await prisma.adminSession.create({
    data: { token: raw, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return signed;
}

export async function validateAdminRequest(request: NextRequest): Promise<boolean> {
  const cookie = request.cookies.get(COOKIE_NAME)?.value;
  if (!cookie) return false;
  const dot = cookie.lastIndexOf('.');
  if (dot === -1) return false;
  const raw = cookie.slice(0, dot);
  const sig = cookie.slice(dot + 1);
  if (sig !== signToken(raw)) return false;

  const session = await prisma.adminSession.findUnique({ where: { token: raw } });
  if (!session || session.expiresAt < new Date()) return false;
  return true;
}

export { COOKIE_NAME, SESSION_TTL_MS };
