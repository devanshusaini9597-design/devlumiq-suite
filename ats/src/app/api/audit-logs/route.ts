import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';
import { Prisma } from '@prisma/client';

/** GET /api/audit-logs — org-scoped activity logs */
export const GET = withPermission('VIEW_AUDIT_LOGS', async (request: NextRequest, _ctx, session) => {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '25', 10) || 25));
    const userId = searchParams.get('userId')?.trim() || undefined;
    const action = searchParams.get('action')?.trim() || undefined;
    const q = searchParams.get('q')?.trim().toLowerCase() || undefined;

    let orgUserIds: string[] | undefined;
    if (session.organizationId) {
      const orgUsers = await prisma.user.findMany({
        where: { organizationId: session.organizationId },
        select: { id: true },
      });
      orgUserIds = orgUsers.map((u) => u.id);
      if (orgUserIds.length === 0) {
        return NextResponse.json({
          logs: [],
          total: 0,
          page: 1,
          pages: 1,
          counts: { login: 0, role_change: 0, security: 0 },
        });
      }
    }

    const where: Prisma.UserActivityLogWhereInput = {
      ...(orgUserIds ? { userId: { in: orgUserIds } } : {}),
      ...(userId ? { userId } : {}),
      ...(action ? { action } : {}),
      ...(q
        ? {
            OR: [
              { action: { contains: q } },
              { user: { name: { contains: q } } },
              { user: { email: { contains: q } } },
            ],
          }
        : {}),
    };

    const baseWhere: Prisma.UserActivityLogWhereInput = orgUserIds
      ? { userId: { in: orgUserIds } }
      : {};

    const [logs, total, loginCount, roleChangeCount, securityCount] = await Promise.all([
      prisma.userActivityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
      prisma.userActivityLog.count({ where }),
      prisma.userActivityLog.count({ where: { ...baseWhere, action: 'login' } }),
      prisma.userActivityLog.count({ where: { ...baseWhere, action: 'role_change' } }),
      prisma.userActivityLog.count({
        where: {
          ...baseWhere,
          action: {
            in: [
              'logout',
              'user_deactivated',
              'impersonate_initiated',
              'impersonate_used',
              'gdpr_erase',
              'gdpr_export',
            ],
          },
        },
      }),
    ]);

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        metadata: l.metadata ?? {},
        entityType: l.entityType ?? null,
        entityId: l.entityId ?? null,
        createdAt: l.createdAt.toISOString(),
        user: l.user,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      counts: {
        login: loginCount,
        role_change: roleChangeCount,
        security: securityCount,
      },
    });
  } catch (e) {
    console.error('GET /api/audit-logs', e);
    return NextResponse.json({ error: 'Failed to load audit logs' }, { status: 500 });
  }
});
