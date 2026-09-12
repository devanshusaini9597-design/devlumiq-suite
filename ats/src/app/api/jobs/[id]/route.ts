import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth, withPermission } from '@/lib/with-permission';

export const GET = withAuth(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const job = await prisma.job.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(session.organizationId ? { companyId: session.organizationId } : {}),
      },
      include: { applications: { include: { candidate: true } } },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      applicants: job.applicants,
      status: job.status,
      postedAt: job.postedAt.toISOString(),
      description: job.description,
      requirements: job.requirements,
      responsibilities: job.responsibilities,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      currency: job.salaryCurrency,
      salaryPeriod: job.salaryPeriod,
      views: job.views,
      applications: job.applications.map((a) => ({
        id: a.id,
        candidateId: a.candidateId,
        candidateName: a.candidate.name,
        candidateEmail: a.candidate.email,
        stage: a.stage,
      })),
    });
  } catch (e) {
    console.error('GET /api/jobs/[id]', e);
    return NextResponse.json({ error: 'Failed to load job' }, { status: 500 });
  }
});

export const PATCH = withPermission('EDIT_JOB', async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, department, location, type, status, description, requirements, salaryMin, salaryMax, currency, responsibilities, salaryPeriod } = body;

    // Verify ownership before updating
    const existing = await prisma.job.findFirst({
      where: {
        id,
        ...(session.organizationId ? { companyId: session.organizationId } : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const toInt = (v: unknown) => {
      if (v === null || v === undefined || v === '') return undefined;
      const n = typeof v === 'number' ? v : parseInt(String(v).replace(/[,\s]/g, ''), 10);
      return Number.isFinite(n) ? n : undefined;
    };

    const job = await prisma.job.update({
      where: { id },
      data: {
        ...(title != null && { title }),
        ...(department != null && { department }),
        ...(location != null && { location }),
        ...(type != null && { type }),
        ...(status != null && { status }),
        ...(description !== undefined && { description }),
        ...(requirements !== undefined && { requirements }),
        ...(responsibilities !== undefined && { responsibilities }),
        ...(salaryMin !== undefined && { salaryMin: toInt(salaryMin) ?? null }),
        ...(salaryMax !== undefined && { salaryMax: toInt(salaryMax) ?? null }),
        ...(currency !== undefined && { salaryCurrency: currency }),
        ...(salaryPeriod !== undefined && { salaryPeriod }),
      },
    });

    return NextResponse.json({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      applicants: job.applicants,
      status: job.status,
      postedAt: job.postedAt.toISOString(),
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      currency: job.salaryCurrency,
    });
  } catch (e) {
    console.error('PATCH /api/jobs/[id]', e);
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }
});

export const DELETE = withPermission('DELETE_JOB', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;

    // Verify ownership before deleting
    const existing = await prisma.job.findFirst({
      where: {
        id,
        ...(session.organizationId ? { companyId: session.organizationId } : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    await prisma.job.update({ where: { id }, data: { deletedAt: new Date() } });
    await prisma.userActivityLog.create({
      data: {
        userId: session.id,
        action: 'job_soft_deleted',
        entityType: 'job',
        entityId: id,
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, softDeleted: true });
  } catch (e) {
    console.error('DELETE /api/jobs/[id]', e);
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }
});
