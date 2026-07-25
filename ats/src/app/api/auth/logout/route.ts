import { NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, DEMO_COOKIE } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST() {
  const session = await getSession().catch(() => null);
  if (session?.id) {
    await prisma.userActivityLog.create({
      data: { userId: session.id, action: 'logout', metadata: {} },
    }).catch(() => {});
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  response.cookies.set(DEMO_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  response.cookies.set('demo_mode', '', { httpOnly: false, path: '/', maxAge: 0 });
  return response;
}
