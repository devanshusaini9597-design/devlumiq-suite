import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';

const RETENTION_DAYS = 30;

/**
 * GET /api/recycle-bin — list soft-deleted candidates & jobs
 * POST { action: 'restore'|'purge', type: 'candidate'|'job', id }
 */
export const GET = withOrgPermission('MANAGE_USERS', async (_req, _ctx, session) => {
  const orgId = session.organizationId!;
  const [candidates, jobs] = await Promise.all([
    prisma.candidate.findMany({
      where: { organizationId: orgId, deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        deletedAt: true,
        createdAt: true,
      },
    }),
    prisma.job.findMany({
      where: { companyId: orgId, deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        title: true,
        department: true,
        status: true,
        deletedAt: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    candidates,
    jobs,
    retentionDays: RETENTION_DAYS,
  });
});

export const POST = withOrgPermission('MANAGE_USERS', async (req: NextRequest, _ctx, session) => {
  const orgId = session.organizationId!;
  const body = await req.json();
  const action = body.action as 'restore' | 'purge';
  const type = body.type as 'candidate' | 'job';
  const id = typeof body.id === 'string' ? body.id : '';

  if (!id || !['restore', 'purge'].includes(action) || !['candidate', 'job'].includes(type)) {
    return NextResponse.json({ error: 'action, type, and id required' }, { status: 400 });
  }

  if (type === 'candidate') {
    const existing = await prisma.candidate.findFirst({
      where: { id, organizationId: orgId, deletedAt: { not: null } },
    });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (action === 'restore') {
      await prisma.candidate.update({ where: { id }, data: { deletedAt: null } });
      await prisma.userActivityLog.create({
        data: {
          userId: session.id,
          action: 'candidate_restored',
          entityType: 'candidate',
          entityId: id,
          metadata: { name: existing.name },
        },
      }).catch(() => {});
      return NextResponse.json({ ok: true, restored: true });
    }

    await prisma.application.deleteMany({ where: { candidateId: id } });
    await prisma.candidate.delete({ where: { id } });
    await prisma.userActivityLog.create({
      data: {
        userId: session.id,
        action: 'candidate_purged',
        entityType: 'candidate',
        entityId: id,
        metadata: { name: existing.name, email: existing.email },
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, purged: true });
  }

  const existing = await prisma.job.findFirst({
    where: { id, companyId: orgId, deletedAt: { not: null } },
  });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (action === 'restore') {
    await prisma.job.update({ where: { id }, data: { deletedAt: null } });
    await prisma.userActivityLog.create({
      data: {
        userId: session.id,
        action: 'job_restored',
        entityType: 'job',
        entityId: id,
        metadata: { title: existing.title },
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, restored: true });
  }

  await prisma.application.deleteMany({ where: { jobId: id } });
  await prisma.job.delete({ where: { id } });
  await prisma.userActivityLog.create({
    data: {
      userId: session.id,
      action: 'job_purged',
      entityType: 'job',
      entityId: id,
      metadata: { title: existing.title },
    },
  }).catch(() => {});
  return NextResponse.json({ ok: true, purged: true });
});
