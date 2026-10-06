import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';
import { assertModuleEnabled } from '@/lib/tenant-modules';

export const GET = withOrgPermission('VIEW_ASSESSMENTS', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ASSESSMENTS');
    if (moduleGate) return moduleGate;
    const { id } = await params;
    const template = await prisma.assessmentTemplate.findFirst({
      where: { id, organizationId: session.organizationId! },
      include: {
        questions: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { assignments: true, questions: true } },
      },
    });

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({ template });
  } catch (error) {
    console.error('Error fetching assessment template:', error);
    return NextResponse.json({ error: 'Failed to fetch template' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('MANAGE_ASSESSMENTS', async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ASSESSMENTS');
    if (moduleGate) return moduleGate;
    const { id } = await params;
    const body = await request.json();
    const { name, description, category, type, duration, difficulty, passingScore, isActive } = body;

    const existing = await prisma.assessmentTemplate.findFirst({
      where: { id, organizationId: session.organizationId! },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    const template = await prisma.assessmentTemplate.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(category !== undefined && { category }),
        ...(type !== undefined && { type }),
        ...(duration !== undefined && { duration }),
        ...(difficulty !== undefined && { difficulty }),
        ...(passingScore !== undefined && { passingScore }),
        ...(isActive !== undefined && { isActive }),
      },
      include: {
        questions: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { assignments: true, questions: true } },
      },
    });

    return NextResponse.json({ template });
  } catch (error) {
    console.error('Error updating assessment template:', error);
    return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
  }
});

export const DELETE = withOrgPermission('MANAGE_ASSESSMENTS', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'ASSESSMENTS');
    if (moduleGate) return moduleGate;
    const { id } = await params;

    const existing = await prisma.assessmentTemplate.findFirst({
      where: { id, organizationId: session.organizationId! },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.assessmentResponse.deleteMany({
        where: { assignment: { templateId: id } },
      });
      await tx.assessmentAssignment.deleteMany({
        where: { templateId: id },
      });
      await tx.assessmentTemplate.delete({
        where: { id },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting assessment template:', error);
    return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
  }
});
