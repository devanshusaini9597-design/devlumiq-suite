import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay, displayToStage } from '@/lib/api-helpers';
import { withOrgPermission, withOrg } from '@/lib/with-permission';
import { checkOrgLimit } from '@/lib/plan-limits';
import {
  isOrgBlindScreeningEnabled,
  maskCandidateForList,
  shouldBlindScreen,
} from '@/lib/blind-screening';

export const GET = withOrg(async (req: NextRequest, _ctx, session) => {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') ?? '50')));
    const skip = (page - 1) * limit;

    const orgFilter = { organizationId: session.organizationId!, deletedAt: null };
    const blindEnabled = shouldBlindScreen(
      session.role,
      await isOrgBlindScreeningEnabled(session.organizationId),
    );

    const [candidates, total] = await Promise.all([
      prisma.candidate.findMany({
        where: orgFilter,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          source: true,
          experience: true,
          currentTitle: true,
          skills: true,
          createdAt: true,
          applications: {
            orderBy: { updatedAt: 'desc' },
            take: 1,
            select: {
              stage: true,
              job: { select: { title: true } },
            },
          },
        },
      }),
      prisma.candidate.count({ where: orgFilter }),
    ]);

    const list = candidates.map((c, i) => {
      const app = c.applications[0];
      const position = app?.job?.title ?? c.currentTitle ?? '';
      const status = app ? stageToDisplay(app.stage) : 'Applied';
      return maskCandidateForList(
        {
          id: c.id,
          name: c.name,
          email: c.email,
          position,
          source: c.source ?? '',
          status,
          createdAt: c.createdAt.toISOString(),
          phone: c.phone ?? '',
          experience: c.experience ?? null,
          currentTitle: c.currentTitle ?? '',
          skills: Array.isArray(c.skills) ? c.skills : [],
        },
        skip + i,
        blindEnabled,
      );
    });

    return NextResponse.json({
      candidates: list,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      blindScreening: blindEnabled,
    });
  } catch (e: any) {
    console.error('GET /api/candidates', e);
    return NextResponse.json({ error: 'Failed to load candidates' }, { status: 500 });
  }
});

export const POST = withOrgPermission('CREATE_CANDIDATE', async (request: NextRequest, _ctx, session) => {
  try {
    const body = await request.json();
    const {
      name, email, phone, source, position, experience, jobId, stage,
      skills, location, currentTitle, currentCompany, linkedInUrl, githubUrl, portfolioUrl,
      summary, tags, resumeParsed, resumeText,
    } = body as {
      name?: string;
      email?: string;
      phone?: string;
      source?: string;
      position?: string;
      experience?: number;
      jobId?: string;
      stage?: string;
      skills?: string[];
      location?: string;
      currentTitle?: string;
      currentCompany?: string;
      linkedInUrl?: string;
      githubUrl?: string;
      portfolioUrl?: string;
      summary?: string;
      tags?: string[];
      resumeParsed?: unknown;
      resumeText?: string;
    };

    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const emailNorm = String(email).trim().toLowerCase();
    const expYears =
      experience == null || experience === ('' as never)
        ? null
        : Number.isFinite(Number(experience))
          ? Math.max(0, Math.min(80, Math.round(Number(experience))))
          : null;

    const existing = await prisma.candidate.findFirst({
      where: {
        organizationId: session.organizationId!,
        OR: [{ email: emailNorm }, { email: String(email).trim() }],
      },
    });
    if (existing && !existing.deletedAt) {
      return NextResponse.json(
        {
          error: 'A candidate with this email already exists. Update the existing profile instead.',
          code: 'DUPLICATE_EMAIL',
          existingId: existing.id,
        },
        { status: 409 },
      );
    }

    // Enforce plan limit (restoring a soft-deleted record does not consume a new seat)
    if (!existing) {
      const limitCheck = await checkOrgLimit(session.organizationId!, 'candidates');
      if (!limitCheck.allowed) {
        return NextResponse.json(
          { error: `Candidate limit reached (${limitCheck.current}/${limitCheck.limit}). Upgrade your plan to add more candidates.`, code: 'PLAN_LIMIT_REACHED' },
          { status: 403 }
        );
      }
    }

    const orgFilter = { companyId: session.organizationId! };
    // Prefer explicit jobId; otherwise do not auto-attach a random open job
    const job = jobId
      ? await prisma.job.findFirst({ where: { id: jobId, ...orgFilter } })
      : null;

    const initialStage = displayToStage(stage || 'Applied') || 'APPLIED';

    const profileFields = {
      name: String(name).trim(),
      email: emailNorm,
      phone: phone ?? null,
      source: source ?? 'Resume Parser',
      experience: expYears,
      skills: skills ?? [],
      tags: tags ?? [],
      location: location ?? null,
      currentTitle: currentTitle ?? position ?? null,
      currentCompany: currentCompany ?? null,
      linkedInUrl: linkedInUrl ?? null,
      githubUrl: githubUrl ?? null,
      portfolioUrl: portfolioUrl ?? null,
      resumeText: resumeText ?? summary ?? null,
      ...(resumeParsed != null ? { resumeParsed } : {}),
      deletedAt: null,
    };

    const candidate = existing
      ? await prisma.candidate.update({
          where: { id: existing.id },
          data: {
            ...profileFields,
            ...(job
              ? {
                  applications: {
                    create: { jobId: job.id, stage: initialStage },
                  },
                }
              : {}),
          },
          include: {
            applications: {
              take: 1,
              include: { job: true },
            },
          },
        })
      : await prisma.candidate.create({
      data: {
        ...profileFields,
        organizationId: session.organizationId!,
        applications: job
          ? { create: { jobId: job.id, stage: initialStage } }
          : undefined,
      },
      include: {
        applications: {
          take: 1,
          include: { job: true },
        },
      },
    });

    const app = candidate.applications[0];
    const positionTitle = app?.job?.title ?? candidate.currentTitle ?? position ?? '';
    const status = app ? stageToDisplay(app.stage) : 'Applied';

    await prisma.userActivityLog.create({
      data: { userId: session.id, action: 'candidate_created', entityType: 'candidate', entityId: candidate.id, metadata: { name: candidate.name, email: candidate.email, position: positionTitle } },
    }).catch(() => {});

    if (session.organizationId) {
      const { notifyNewApplication } = await import('@/lib/push');
      await notifyNewApplication({
        organizationId: session.organizationId,
        candidateName: candidate.name,
        jobTitle: positionTitle || 'Open role',
        candidateId: candidate.id,
      }).catch(() => {});

      const { dispatchOrgWebhooks } = await import('@/lib/dispatch-webhooks');
      void dispatchOrgWebhooks(session.organizationId, 'candidate.created', {
        id: candidate.id,
        name: candidate.name,
        email: candidate.email,
        status,
      });
    }

    return NextResponse.json({
      id: candidate.id,
      name: candidate.name,
      email: candidate.email,
      position: positionTitle,
      source: candidate.source ?? '',
      status,
      createdAt: candidate.createdAt.toISOString(),
      phone: candidate.phone ?? '',
      experience: candidate.experience ?? null,
    });
  } catch (e: unknown) {
    const err = e as { code?: string; message?: string };
    console.error('POST /api/candidates', e);
    if (err?.code === 'P2002') {
      return NextResponse.json(
        { error: 'A candidate with this email already exists.', code: 'DUPLICATE_EMAIL' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'Failed to create candidate' }, { status: 500 });
  }
});
