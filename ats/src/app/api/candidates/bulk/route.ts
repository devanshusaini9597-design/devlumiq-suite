import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import { displayToStage } from '@/lib/api-helpers';
import { syncHiredCandidateToHRMS, buildHiredPayload } from '@/lib/hrms-sync';

/**
 * Bulk delete candidates — scoped strictly to the caller's organization.
 */
export const DELETE = withOrgPermission('DELETE_CANDIDATE', async (request: NextRequest, _ctx, session) => {
  try {
    const { ids } = await request.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'No candidate IDs provided' }, { status: 400 });
    }

    const orgId = session.organizationId!;
    const safeIds = ids.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0);

    // Only IDs that belong to this tenant
    const owned = await prisma.candidate.findMany({
      where: { id: { in: safeIds }, organizationId: orgId },
      select: { id: true },
    });
    const ownedIds = owned.map((c) => c.id);

    if (ownedIds.length === 0) {
      return NextResponse.json({ success: true, deleted: 0 });
    }

    await prisma.application.deleteMany({
      where: { candidateId: { in: ownedIds } },
    });

    await prisma.candidateNote.deleteMany({
      where: { candidateId: { in: ownedIds } },
    });

    await prisma.comment.deleteMany({
      where: { candidateId: { in: ownedIds } },
    });

    await prisma.resume.deleteMany({
      where: { candidateId: { in: ownedIds } },
    });

    const result = await prisma.candidate.deleteMany({
      where: { id: { in: ownedIds }, organizationId: orgId },
    });

    return NextResponse.json({
      success: true,
      deleted: result.count,
    });
  } catch (error) {
    console.error('Error in bulk delete:', error);
    return NextResponse.json({ error: 'Failed to delete candidates' }, { status: 500 });
  }
});

/**
 * Bulk update candidate application stage — org-scoped.
 */
export const PATCH = withOrgPermission('MOVE_APPLICATION', async (request: NextRequest, _ctx, session) => {
  try {
    const { ids, stage } = await request.json();

    if (!Array.isArray(ids) || ids.length === 0 || !stage) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const prismaStage = displayToStage(String(stage)) || String(stage).toUpperCase();
    const orgId = session.organizationId!;
    const safeIds = ids.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0);

    const candidates = await prisma.candidate.findMany({
      where: { id: { in: safeIds }, organizationId: orgId },
      include: {
        applications: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            job: { select: { title: true, id: true } },
          },
        },
        candidateSkills: { include: { skill: { select: { name: true } } } },
        offerLetters: {
          orderBy: { updatedAt: 'desc' },
          take: 5,
          select: { startDate: true, status: true, jobId: true },
        },
      },
    });

    const updatedApps: Array<{
      id: string;
      jobId: string;
      candidate: {
        name: string;
        email: string;
        phone?: string | null;
        skills?: unknown;
        candidateSkills?: Array<{ skill?: { name?: string | null } | null }> | null;
        offerLetters?: Array<{ startDate?: Date | null; status?: string | null; jobId?: string | null }> | null;
      };
      job: { title: string };
    }> = [];

    const updates = [];
    for (const candidate of candidates) {
      if (candidate.applications.length > 0) {
        const application = candidate.applications[0];
        updates.push(
          prisma.application.update({
            where: { id: application.id },
            data: { stage: prismaStage },
          }),
        );
        updatedApps.push({
          id: application.id,
          jobId: application.jobId,
          candidate: {
            name: candidate.name,
            email: candidate.email,
            phone: candidate.phone,
            skills: candidate.skills,
            candidateSkills: candidate.candidateSkills ?? [],
            offerLetters: candidate.offerLetters ?? [],
          },
          job: { title: application.job?.title || 'Employee' },
        });
      }
    }

    await Promise.all(updates);

    let hrmsSynced = 0;
    let hrmsFailed = 0;
    if (prismaStage === 'HIRED' && updatedApps.length > 0) {
      for (const application of updatedApps) {
        const result = await syncHiredCandidateToHRMS(buildHiredPayload(application, orgId));
        if (result.ok) hrmsSynced += 1;
        else {
          hrmsFailed += 1;
          console.warn('[hrms-sync] bulk hire failed:', application.candidate.email, result.error);
        }
      }
    }

    if (candidates.length > 0) {
      await prisma.activityLog.createMany({
        data: candidates.map((c) => ({
          type: 'status_changed',
          payload: JSON.stringify({
            candidateId: c.id,
            to: prismaStage,
            timestamp: new Date().toISOString(),
          }),
        })),
      });
    }

    return NextResponse.json({
      success: true,
      updated: updates.length,
      hired: prismaStage === 'HIRED',
      hrmsSynced,
      hrmsFailed,
    });
  } catch (error) {
    console.error('Error in bulk update:', error);
    return NextResponse.json({ error: 'Failed to update candidates' }, { status: 500 });
  }
});
