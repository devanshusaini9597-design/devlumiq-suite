import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';

export const DELETE = withOrgPermission('RUN_BACKGROUND_CHECKS', async (
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  session: SessionUser,
) => {
  try {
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
