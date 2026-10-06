import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';
import { Prisma } from '@prisma/client';
import { assertModuleEnabled } from '@/lib/tenant-modules';

const ALLOWED_STATUSES = new Set([
  'pending',
  'in_progress',
  'complete',
  'clear',
  'consider',
  'suspended',
  'failed',
]);

function includeCheck() {
  return {
    candidate: { select: { id: true, name: true, email: true } },
    application: { select: { job: { select: { title: true } } } },
  } satisfies Prisma.BackgroundCheckInclude;
}

export const DELETE = withOrgPermission('RUN_BACKGROUND_CHECKS', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'BACKGROUND_CHECKS');
    if (moduleGate) return moduleGate;
    const { id } = await params;

    const existingCheck = await prisma.backgroundCheck.findFirst({
      where: {
        id,
        candidate: { organizationId: session.organizationId! },
      },
    });

    if (!existingCheck) {
      return NextResponse.json(
        { error: 'Background check not found' },
        { status: 404 },
      );
    }

    await prisma.backgroundCheck.delete({
      where: { id: existingCheck.id },
    });

    return NextResponse.json({
      success: true,
      message: 'Background check deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting background check:', error);
    return NextResponse.json(
      { error: 'Failed to delete background check' },
      { status: 500 },
    );
  }
});

export const GET = withOrgPermission('VIEW_BACKGROUND_CHECKS', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'BACKGROUND_CHECKS');
    if (moduleGate) return moduleGate;
    const { id } = await params;

    const check = await prisma.backgroundCheck.findFirst({
      where: {
        id,
        candidate: { organizationId: session.organizationId! },
      },
      include: {
        candidate: {
          select: { id: true, name: true, email: true },
        },
        application: {
          select: {
            job: {
              select: { title: true },
            },
          },
        },
      },
    });

    if (!check) {
      return NextResponse.json(
        { error: 'Background check not found' },
        { status: 404 },
      );
    }

    return NextResponse.json(check);
  } catch (error) {
    console.error('Error fetching background check:', error);
    return NextResponse.json(
      { error: 'Failed to fetch background check' },
      { status: 500 },
    );
  }
});

export const PATCH = withOrgPermission('RUN_BACKGROUND_CHECKS', async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'BACKGROUND_CHECKS');
    if (moduleGate) return moduleGate;
    const { id } = await params;
    const existing = await prisma.backgroundCheck.findFirst({
      where: { id, candidate: { organizationId: session.organizationId! } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Background check not found' }, { status: 404 });
    }

    const body = await request.json();
    const data: Prisma.BackgroundCheckUpdateInput = {};

    if (typeof body.status === 'string') {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }
      data.status = body.status;
      if (['complete', 'clear', 'consider', 'suspended'].includes(body.status) && !existing.completedAt) {
        data.completedAt = new Date();
      }
    }
    if (typeof body.consentObtained === 'boolean') {
      data.consentObtained = body.consentObtained;
      data.consentDate = body.consentObtained ? new Date() : null;
    }
    if (typeof body.resultSummary === 'string' || body.resultSummary === null) {
      data.resultSummary = body.resultSummary;
    }
    if (typeof body.reportUrl === 'string' || body.reportUrl === null) {
      data.reportUrl = body.reportUrl;
    }
    if (typeof body.notes === 'string' || body.notes === null) {
      data.notes = body.notes;
    }
    if (typeof body.adverseActionRequired === 'boolean') {
      data.adverseActionRequired = body.adverseActionRequired;
    }
    if (Array.isArray(body.checkTypes)) {
      data.checkTypes = body.checkTypes.filter((t: unknown) => typeof t === 'string');
    }
    if (typeof body.packageType === 'string' || body.packageType === null) {
      data.packageType = body.packageType;
    }

    const check = await prisma.backgroundCheck.update({
      where: { id: existing.id },
      data,
      include: includeCheck(),
    });

    return NextResponse.json({ success: true, check });
  } catch (error) {
    console.error('Error updating background check:', error);
    return NextResponse.json({ error: 'Failed to update check' }, { status: 500 });
  }
});
