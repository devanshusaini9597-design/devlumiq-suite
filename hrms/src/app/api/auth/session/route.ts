/**
 * GET /api/auth/session
 *
 * Lightweight "whoami" — returns the currently authenticated AuthUser
 * (id, name, email, role) without requiring an Employee record to exist.
 * Used by the frontend to gate UI such as the Super Admin nav link and
 * the /super-admin page, since SUPER_ADMIN accounts are not tenant
 * employees and won't resolve via /api/hrms/me.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveAuthUser } from '@/lib/server-auth';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';

export async function GET(request: NextRequest) {
  try {
    await ensureAppMysqlSchema();
    const auth = await resolveAuthUser(request);
    if (!auth) return NextResponse.json({ user: null });

    const user = await prisma.authUser.findUnique({
      where: { id: auth.authUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        companyId: true,
        company: { select: { name: true, isDemo: true } },
      },
    });

    if (!user || !user.isActive) return NextResponse.json({ user: null });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        companyName: user.company?.name ?? null,
        isDemo: user.company?.isDemo ?? false,
        initials: user.name.slice(0, 2).toUpperCase(),
      },
    });
  } catch (e) {
    console.error('GET /api/auth/session', e);
    return NextResponse.json({ user: null });
  }
}
