/**
 * Platform portal session inventory + revoke.
 */
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import {
  getPlatformSession,
  PLATFORM_SESSION_COOKIE,
  platformCookieOptions,
  verifyPlatformSession,
} from '@/lib/platform-auth';
import { jsonWithRequestId } from '@/lib/request-id';
import {
  listPlatformUserSessions,
  revokeAllPlatformSessions,
  revokeOtherPlatformSessions,
  revokePlatformUserSession,
} from '@/lib/platform-sessions';
import { prisma } from '@/lib/blog-db';

function mapSession(
  row: {
    id: string;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: Date;
    lastSeenAt: Date;
    expiresAt: Date;
  },
  currentId: string | null,
) {
  return {
    id: row.id,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    createdAt: row.createdAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    current: currentId === row.id,
  };
}

async function currentSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyPlatformSession(token);
  return payload?.sessionId || null;
}

export async function GET(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });

  const currentId = await currentSessionId();
  const sessions = await listPlatformUserSessions(user.id);
  return jsonWithRequestId(request, {
    sessions: sessions.map((s) => mapSession(s, currentId)),
    currentSessionId: currentId,
  });
}

export async function DELETE(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return jsonWithRequestId(request, { error: 'id required' }, { status: 400 });

  const currentId = await currentSessionId();
  if (id === currentId) {
    return jsonWithRequestId(
      request,
      { error: 'Cannot revoke the current session. Sign out instead, or use revoke-others.' },
      { status: 400 },
    );
  }

  const ok = await revokePlatformUserSession(user.id, id);
  if (!ok) return jsonWithRequestId(request, { error: 'Session not found' }, { status: 404 });
  return jsonWithRequestId(request, { ok: true, revoked: id });
}

export async function POST(request: NextRequest) {
  const user = await getPlatformSession();
  if (!user) return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const action = body.action as string;
  const currentId = await currentSessionId();

  if (action === 'revoke-others') {
    const count = await revokeOtherPlatformSessions(user.id, currentId);
    return jsonWithRequestId(request, {
      ok: true,
      revokedCount: count,
      message: `Revoked ${count} other session(s).`,
    });
  }

  if (action === 'revoke-all') {
    await revokeAllPlatformSessions(user.id);
    const updated = await prisma.platformUser.update({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
    });
    const res = jsonWithRequestId(request, {
      ok: true,
      revokedAll: true,
      message: 'All sessions revoked. Sign in again.',
      tokenVersion: updated.tokenVersion,
    });
    res.cookies.set(PLATFORM_SESSION_COOKIE, '', { ...platformCookieOptions(0), maxAge: 0 });
    return res;
  }

  return jsonWithRequestId(request, { error: 'Invalid action' }, { status: 400 });
}
