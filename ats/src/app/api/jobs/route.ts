import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission, withOrg } from '@/lib/with-permission';
import { checkOrgLimit } from '@/lib/plan-limits';
import type { SessionUser } from '@/lib/auth';

export const GET = withOrg(async (_req, _ctx, session: SessionUser) => {
  try {
    const jobs = await prisma.job.findMany({
      where: { companyId: session.organizationId!, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        company: {
          select: {
            name: true,
            logoUrl: true,
          },
        },
        _count: {
          select: { applications: true }
        }
      },
    });

    const list = jobs.map((j) => ({
      id: j.id,
      title: j.title,
      department: j.department,
      location: j.location,
      type: j.type,
      applicants: j._count.applications,
      status: j.status,
      postedAt: j.postedAt.toISOString(),
      views: j.views ?? 0,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      currency: j.salaryCurrency,
      description: j.description,
      requirements: j.requirements,
      responsibilities: j.responsibilities,
      company: j.company,
    }));

    return NextResponse.json({ jobs: list });
  } catch (e) {
    console.error('GET /api/jobs', e);
    return NextResponse.json({ jobs: [], error: 'Failed to load jobs' }, { status: 500 });
  }
});

export const POST = withOrgPermission('CREATE_JOB', async (request: NextRequest, _ctx, session) => {
  try {
    const body = await request.json();
    const {
      title, department, location, type, status, description, requirements,
      responsibilities, salaryMin, salaryMax, currency, salaryPeriod,
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const limitCheck = await checkOrgLimit(session.organizationId!, 'jobs');
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Job limit reached (${limitCheck.current}/${limitCheck.limit}). Upgrade your plan to add more jobs.`, code: 'PLAN_LIMIT_REACHED' },
        { status: 403 }
      );
    }

    const company = await prisma.company.findUnique({ where: { id: session.organizationId! } });
    if (!company) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const toInt = (v: unknown) => {
      if (v === null || v === undefined || v === '') return undefined;
      const n = typeof v === 'number' ? v : parseInt(String(v).replace(/[,\s]/g, ''), 10);
      return Number.isFinite(n) ? n : undefined;
    };

    const job = await prisma.job.create({
      data: {
        title,
        department: department ?? 'General',
        location: location ?? 'Remote',
        type: type ?? 'Full-time',
        status: status ?? 'Active',
        description,
        requirements,
        ...(responsibilities != null && { responsibilities }),
        ...(toInt(salaryMin) !== undefined && { salaryMin: toInt(salaryMin) }),
        ...(toInt(salaryMax) !== undefined && { salaryMax: toInt(salaryMax) }),
        ...(currency && { salaryCurrency: String(currency) }),
        ...(salaryPeriod && { salaryPeriod: String(salaryPeriod) }),
        companyId: company.id,
      },
    });

    await prisma.userActivityLog.create({
      data: { userId: session.id, action: 'job_created', entityType: 'job', entityId: job.id, metadata: { title: job.title, department: job.department } },
    }).catch(() => {});

    if (job.status === 'Active' || job.status === 'Published') {
      const { dispatchOrgWebhooks } = await import('@/lib/dispatch-webhooks');
      void dispatchOrgWebhooks(session.organizationId!, 'job.published', {
        id: job.id,
        title: job.title,
        department: job.department,
        status: job.status,
      });
    }

    return NextResponse.json({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      applicants: 0,
      status: job.status,
      postedAt: job.postedAt.toISOString(),
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      currency: job.salaryCurrency,
    });
  } catch (e) {
    console.error('POST /api/jobs', e);
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
});
