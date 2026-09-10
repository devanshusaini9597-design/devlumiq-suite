import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import type { SessionUser } from '@/lib/auth';
import { assertModuleEnabled } from '@/lib/tenant-modules';

export const GET = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'REFERRALS');
    if (moduleGate) return moduleGate;
    const { searchParams } = new URL(request.url);
    const referrerId = searchParams.get('referrerId');

    const referrals = await prisma.referral.findMany({
      where: {
        program: { organizationId: session.organizationId! },
        ...(referrerId ? { referrerId } : {}),
      },
      include: {
        program: {
          select: { name: true, rewardAmount: true, rewardCurrency: true },
        },
        referrer: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(referrals);
  } catch (error) {
    console.error('Error fetching referrals:', error);
    return NextResponse.json([], { status: 500 });
  }
});

export const POST = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const moduleGate = await assertModuleEnabled(orgId, 'REFERRALS');
    if (moduleGate) return moduleGate;
    const { programId, referrerId, candidateName, candidateEmail, candidatePhone, relationship, notes } = await request.json();

    if (!programId) {
      return NextResponse.json({ error: 'programId is required' }, { status: 400 });
    }

    const program = await prisma.referralProgram.findFirst({
      where: { id: programId, organizationId: orgId },
    });
    if (!program) {
      return NextResponse.json({ error: 'Referral program not found' }, { status: 404 });
    }

    const referral = await prisma.referral.create({
      data: {
        programId,
        referrerId,
        candidateName,
        candidateEmail,
        candidatePhone,
        relationship,
        notes,
        status: 'submitted',
        rewardStatus: 'pending',
      },
    });

    return NextResponse.json({ success: true, referral });
  } catch (error) {
    console.error('Error creating referral:', error);
    return NextResponse.json({ error: 'Failed to create referral' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('MANAGE_REFERRALS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const moduleGate = await assertModuleEnabled(orgId, 'REFERRALS');
    if (moduleGate) return moduleGate;
    const { id, status, rewardStatus, rewardAmount } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Referral id is required' }, { status: 400 });
    }

    const existing = await prisma.referral.findFirst({
      where: { id, program: { organizationId: orgId } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Referral not found' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = { status };
    if (rewardStatus) updateData.rewardStatus = rewardStatus;
    if (rewardAmount) updateData.rewardAmount = rewardAmount;
    if (status === 'paid') updateData.rewardPaidAt = new Date();

    const referral = await prisma.referral.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, referral });
  } catch (error) {
    console.error('Error updating referral:', error);
    return NextResponse.json({ error: 'Failed to update referral' }, { status: 500 });
  }
});
