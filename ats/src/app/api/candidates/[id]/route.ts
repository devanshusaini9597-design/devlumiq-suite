import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stageToDisplay } from '@/lib/api-helpers';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import { dispatchOrgWebhooks } from '@/lib/dispatch-webhooks';
import {
  applyBlindScreening,
  isOrgBlindScreeningEnabled,
  shouldBlindScreen,
} from '@/lib/blind-screening';

export const GET = withOrg(async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const check = await assertCandidateInOrg(id, session.organizationId);
    if (!check.ok) return check.response;

    const candidate = await prisma.candidate.findFirst({
      where: { id, organizationId: session.organizationId!, deletedAt: null },
      include: {
        applications: { include: { job: true } },
      },
    });

    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    const app = candidate.applications[0];
    const position = app?.job?.title ?? candidate.currentTitle ?? '';
    const status = app ? stageToDisplay(app.stage) : 'Applied';

    const toStringList = (value: unknown): string[] => {
      if (value == null) return [];
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return [];
        if (trimmed.startsWith('[')) {
          try {
            return toStringList(JSON.parse(trimmed));
          } catch {
            /* fall through */
          }
        }
        return trimmed.split(/[,;|]+/).map((s) => s.trim()).filter(Boolean);
      }
      if (!Array.isArray(value)) return [];
      return value
        .map((item) => {
          if (typeof item === 'string') return item.trim();
          if (item && typeof item === 'object') {
            const o = item as Record<string, unknown>;
            const label = o.name ?? o.label ?? o.skill ?? o.value;
            return typeof label === 'string' ? label.trim() : '';
          }
          return '';
        })
        .filter(Boolean);
    };

    let payload = {
      id: candidate.id,
      name: candidate.name,
      email: candidate.email,
      position,
      source: candidate.source ?? '',
      status,
      createdAt: candidate.createdAt.toISOString(),
      phone: candidate.phone ?? '',
      skills: toStringList(candidate.skills),
      tags: toStringList(candidate.tags),
      experience: candidate.experience,
      location: candidate.location ?? '',
      city: candidate.city ?? '',
      country: candidate.country ?? '',
      currentTitle: candidate.currentTitle ?? '',
      currentCompany: candidate.currentCompany ?? '',
      linkedInUrl: candidate.linkedInUrl ?? '',
      portfolioUrl: candidate.portfolioUrl ?? '',
      githubUrl: candidate.githubUrl ?? '',
      websiteUrl: candidate.websiteUrl ?? '',
      resumeUrl: candidate.resumeUrl ?? '',
      resumeParsed: candidate.resumeParsed,
      applications: candidate.applications.map((a) => ({
        id: a.id,
        jobId: a.jobId,
        jobTitle: a.job?.title ?? '',
        stage: stageToDisplay(a.stage),
        createdAt: a.createdAt.toISOString(),
      })),
      blindScreening: false,
    };

    if (
      shouldBlindScreen(
        session.role,
        await isOrgBlindScreeningEnabled(session.organizationId),
      )
    ) {
      payload = {
        ...applyBlindScreening(payload, true),
        blindScreening: true,
      };
    }

    return NextResponse.json(payload);
  } catch (e) {
    console.error('GET /api/candidates/[id]', e);
    return NextResponse.json({ error: 'Failed to load candidate' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('EDIT_CANDIDATE', async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const check = await assertCandidateInOrg(id, session.organizationId);
    if (!check.ok) return check.response;

    const body = await request.json();
    const {
      name, email, phone, source, experience, currentTitle, position,
      skills, tags, location, currentCompany, linkedInUrl, githubUrl, portfolioUrl,
      resumeText, resumeParsed, summary,
    } = body as {
      name?: string;
      email?: string;
      phone?: string;
      source?: string;
      experience?: number | null;
      currentTitle?: string;
      position?: string;
      skills?: string[];
      tags?: string[];
      location?: string;
      currentCompany?: string;
      linkedInUrl?: string;
      githubUrl?: string;
      portfolioUrl?: string;
      resumeText?: string;
      resumeParsed?: unknown;
      summary?: string;
    };

    const resolvedTitle =
      currentTitle != null ? currentTitle : position != null ? position : undefined;
    const expYears =
      experience === undefined
        ? undefined
        : experience == null || !Number.isFinite(Number(experience))
          ? null
          : Math.max(0, Math.min(80, Math.round(Number(experience))));

    const candidate = await prisma.candidate.update({
      where: { id },
      data: {
        ...(name != null && { name }),
        ...(email != null && { email: String(email).trim().toLowerCase() }),
        ...(phone != null && { phone }),
        ...(source != null && { source }),
        ...(expYears !== undefined && { experience: expYears }),
        ...(resolvedTitle !== undefined && { currentTitle: resolvedTitle || null }),
        ...(skills != null && { skills }),
        ...(tags != null && { tags }),
        ...(location !== undefined && { location: location || null }),
        ...(currentCompany !== undefined && { currentCompany: currentCompany || null }),
        ...(linkedInUrl !== undefined && { linkedInUrl: linkedInUrl || null }),
        ...(githubUrl !== undefined && { githubUrl: githubUrl || null }),
        ...(portfolioUrl !== undefined && { portfolioUrl: portfolioUrl || null }),
        ...((resumeText != null || summary != null) && { resumeText: resumeText ?? summary ?? null }),
        ...(resumeParsed != null && { resumeParsed }),
      },
      include: {
        applications: { take: 1, include: { job: true } },
      },
    });

    const app = candidate.applications[0];
    const positionTitle = app?.job?.title ?? candidate.currentTitle ?? '';
    const status = app ? stageToDisplay(app.stage) : 'Applied';

    void dispatchOrgWebhooks(session.organizationId!, 'candidate.updated', {
      id: candidate.id,
      name: candidate.name,
      email: candidate.email,
      status,
    });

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
      currentTitle: candidate.currentTitle ?? '',
    });
  } catch (e) {
    console.error('PATCH /api/candidates/[id]', e);
    return NextResponse.json({ error: 'Failed to update candidate' }, { status: 500 });
  }
});

export const DELETE = withOrgPermission('DELETE_CANDIDATE', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session
) => {
  try {
    const { id } = await params;
    const check = await assertCandidateInOrg(id, session.organizationId);
    if (!check.ok) return check.response;

    await prisma.candidate.updateMany({
      where: { id, organizationId: session.organizationId! },
      data: { deletedAt: new Date() },
    });
    await prisma.userActivityLog.create({
      data: {
        userId: session.id,
        action: 'candidate_soft_deleted',
        entityType: 'candidate',
        entityId: id,
      },
    }).catch(() => {});
    return NextResponse.json({ ok: true, softDeleted: true });
  } catch (e) {
    console.error('DELETE /api/candidates/[id]', e);
    return NextResponse.json({ error: 'Failed to delete candidate' }, { status: 500 });
  }
});
