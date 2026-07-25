import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, signSession, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth';

const TIMEZONE_RE = /^UTC([+-](?:1[0-4]|[0-9])(?::[0-5]\d)?)$/i;

function normalizeTimezone(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^[A-Za-z_]+\/[A-Za-z_/\-+]+$/.test(t)) return t;
  const upper = t.toUpperCase().replace(/\s/g, '');
  if (upper === 'UTC' || upper === 'UTC+0' || upper === 'UTC-0' || upper === 'UTC±0') return 'UTC';
  if (TIMEZONE_RE.test(upper)) return upper;
  return null;
}

/** GET /api/users/me — return the current user's profile + preferences */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  let timezone = 'UTC';
  try {
    const settings = await (prisma as any).userSettings.findUnique({
      where: { userId: session.id },
      select: { timezone: true },
    });
    if (settings?.timezone) timezone = settings.timezone;
  } catch {
    // UserSettings table may be unavailable on older DBs — fall back to UTC
  }

  return NextResponse.json({
    user: {
      ...user,
      timezone,
    },
  });
}

/** PATCH /api/users/me — update name, email, and/or timezone */
export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { name?: string; email?: string; timezone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const name = (body?.name ?? '').toString().trim();
  const email = (body?.email ?? '').toString().trim().toLowerCase();
  const timezoneRaw = body?.timezone != null ? String(body.timezone).trim() : undefined;

  if (!name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
  }

  let timezone: string | undefined;
  if (timezoneRaw !== undefined) {
    const normalized = normalizeTimezone(timezoneRaw);
    if (!normalized) {
      return NextResponse.json({ error: 'Invalid timezone' }, { status: 400 });
    }
    timezone = normalized;
  }

  // Check email uniqueness if it changed
  if (email !== session.email) {
    const conflict = await prisma.user.findUnique({ where: { email } });
    if (conflict) {
      return NextResponse.json({ error: 'Email already in use by another account' }, { status: 409 });
    }
  }

  const updated = await prisma.user.update({
    where: { id: session.id },
    data: { name, email },
    select: { id: true, name: true, email: true, role: true, tokenVersion: true, createdAt: true },
  });

  let savedTimezone = 'UTC';
  if (timezone) {
    try {
      const settings = await (prisma as any).userSettings.upsert({
        where: { userId: session.id },
        create: { userId: session.id, timezone },
        update: { timezone },
        select: { timezone: true },
      });
      savedTimezone = settings.timezone;
    } catch {
      // Persist client-side if table unavailable
      savedTimezone = timezone;
    }
  } else {
    try {
      const settings = await (prisma as any).userSettings.findUnique({
        where: { userId: session.id },
        select: { timezone: true },
      });
      if (settings?.timezone) savedTimezone = settings.timezone;
    } catch {
      /* ignore */
    }
  }

  // Refresh session cookie preserving organizationId and tokenVersion
  const newToken = signSession({
    userId: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    organizationId: session.organizationId,
    tokenVersion: updated.tokenVersion,
  });
  const response = NextResponse.json({
    user: { ...updated, timezone: savedTimezone },
  });
  response.cookies.set(SESSION_COOKIE, newToken, sessionCookieOptions());
  return response;
}
