import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';

export async function GET(_request: NextRequest) {
  try {
    await ensureAppMysqlSchema();
    const session = await getSession();
    if (!session) return NextResponse.json({ user: null });

    let isDemo = false;
    if (session.organizationId) {
      const company = await prisma.company.findUnique({
        where: { id: session.organizationId },
        select: { isDemo: true },
      });
      isDemo = company?.isDemo ?? false;
    }

    return NextResponse.json({
      user: {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.role,
        organizationId: session.organizationId ?? null,
        initials: session.name.slice(0, 2).toUpperCase(),
        isDemo,
      },
    });
  } catch (e) {
    console.error('GET /api/auth/session', e);
    return NextResponse.json({ user: null });
  }
}
