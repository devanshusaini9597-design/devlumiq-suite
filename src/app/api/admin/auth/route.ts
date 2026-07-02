/**
 * POST /api/admin/auth  — Blog admin login
 * DELETE /api/admin/auth — logout
 *
 * Body: { password: string }
 * Env: BLOG_ADMIN_PASSWORD
 */
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSession, COOKIE_NAME, SESSION_TTL_MS } from '@/lib/blog-admin-auth';

export async function POST(request: NextRequest) {
  const { password } = await request.json();
  const expected = process.env.BLOG_ADMIN_PASSWORD;

  if (!expected) {
    return NextResponse.json({ error: 'BLOG_ADMIN_PASSWORD not set' }, { status: 503 });
  }
  if (password !== expected) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }

  const signed = await createAdminSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, signed, {
    httpOnly: true,
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, '', { maxAge: 0, path: '/' });
  return res;
}
