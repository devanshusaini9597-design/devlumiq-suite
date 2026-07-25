import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';
import { checkrApiJson } from '@/lib/checkr-client';
import { resolveCheckrApiKey } from '@/lib/org-credentials';

export const POST = withOrgPermission('VIEW_BACKGROUND_CHECKS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const apiKey = await resolveCheckrApiKey(session.organizationId);
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Checkr is not configured. Paste your Checkr API key under Settings → Integrations or Settings → API Keys (BYOK).',
        },
        { status: 503 },
      );
    }

    const body = await request.json();
    const {
      candidateId,
      candidateEmail,
      candidatePhone,
      candidateName,
      packageType = 'standard',
      customPackages,
      workflowId,
    } = body;

    const candidateCheck = await assertCandidateInOrg(candidateId, session.organizationId);
    if (!candidateCheck.ok) return candidateCheck.response;

    const nameParts = candidateName?.split(' ') || ['', ''];
    const candidateData = await checkrApiJson<{ id: string }>(session.organizationId, '/candidates', {
      method: 'POST',
      body: JSON.stringify({
        first_name: nameParts[0],
        last_name: nameParts.slice(1).join(' ') || 'Unknown',
        email: candidateEmail,
        phone: candidatePhone,
        metadata: {
          ats_candidate_id: candidateId,
        },
      }),
    });

    const invitationData = await checkrApiJson<{
      id: string;
      invitation_url?: string;
      expires_at?: string;
    }>(session.organizationId, '/invitations', {
      method: 'POST',
      body: JSON.stringify({
        candidate_id: candidateData.id,
        package: packageType,
        ...(customPackages && { package_ids: customPackages }),
        ...(workflowId && { workflow_id: workflowId }),
        email: candidateEmail,
        custom_message: {
          subject: 'Background Check Required',
          body: 'Please complete the background check process by clicking the link below.',
        },
      }),
    });

    const bgCheck = await prisma.backgroundCheck.create({
      data: {
        candidateId,
        provider: 'CHECKR',
        providerCandidateId: candidateData.id,
        providerInvitationId: invitationData.id,
        status: 'pending',
        packageType,
        invitationUrl: invitationData.invitation_url,
        expiresAt: invitationData.expires_at ? new Date(invitationData.expires_at) : null,
        checkTypes: ['criminal', 'employment', 'education', 'mvr'],
      },
    });

    return NextResponse.json({
      success: true,
      backgroundCheckId: bgCheck.id,
      checkrCandidateId: candidateData.id,
      invitationId: invitationData.id,
      invitationUrl: invitationData.invitation_url,
      message: 'Background check invitation sent successfully',
    });
  } catch (error) {
    console.error('Error creating Checkr background check:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create background check' },
      { status: 500 },
    );
  }
});

export const GET = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');
    const status = searchParams.get('status');

    if (candidateId) {
      const candidateCheck = await assertCandidateInOrg(candidateId, orgId);
      if (!candidateCheck.ok) return candidateCheck.response;
    }

    const checks = await prisma.backgroundCheck.findMany({
      where: {
        candidate: { organizationId: orgId },
        ...(candidateId && { candidateId }),
        ...(status && { status }),
        provider: 'CHECKR',
      },
      include: {
        candidate: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const apiKey = await resolveCheckrApiKey(orgId);
    if (apiKey) {
      const syncedChecks = await Promise.all(
        checks.map(async (check) => {
          if (check.providerInvitationId && !['complete', 'clear', 'dispute'].includes(check.status)) {
            try {
              const checkrData = await checkrApiJson<{
                status: string;
                completed_at?: string;
              }>(orgId, `/invitations/${check.providerInvitationId}`);

              if (checkrData.status !== check.status) {
                await prisma.backgroundCheck.updateMany({
                  where: {
                    id: check.id,
                    candidate: { organizationId: orgId },
                  },
                  data: {
                    status: mapCheckrStatus(checkrData.status),
                    completedAt: checkrData.completed_at ? new Date(checkrData.completed_at) : null,
                  },
                });
              }

              return {
                ...check,
                status: mapCheckrStatus(checkrData.status),
                checkrData,
              };
            } catch (error) {
              console.error(`Error syncing Checkr data for check ${check.id}:`, error);
              return check;
            }
          }
          return check;
        }),
      );

      return NextResponse.json({
        success: true,
        checks: syncedChecks,
      });
    }

    return NextResponse.json({
      success: true,
      checks,
    });
  } catch (error) {
    console.error('Error fetching background checks:', error);
    return NextResponse.json({ success: true, checks: [] }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('RUN_BACKGROUND_CHECKS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const orgId = session.organizationId!;
    const { checkId, status, reportUrl, notes } = await request.json();

    const updateData: Record<string, unknown> = {
      status,
      updatedAt: new Date(),
    };

    if (reportUrl) updateData.reportUrl = reportUrl;
    if (notes) updateData.notes = notes;
    if (status === 'complete' || status === 'clear' || status === 'consider') {
      updateData.completedAt = new Date();
    }

    const result = await prisma.backgroundCheck.updateMany({
      where: {
        id: checkId,
        candidate: { organizationId: orgId },
      },
      data: updateData,
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Background check not found' }, { status: 404 });
    }

    const updatedCheck = await prisma.backgroundCheck.findFirst({
      where: { id: checkId, candidate: { organizationId: orgId } },
    });

    return NextResponse.json({
      success: true,
      check: updatedCheck,
      message: 'Background check updated successfully',
    });
  } catch (error) {
    console.error('Error updating background check:', error);
    return NextResponse.json(
      { error: 'Failed to update background check' },
      { status: 500 },
    );
  }
});

function mapCheckrStatus(checkrStatus: string): string {
  const statusMap: Record<string, string> = {
    pending: 'pending',
    in_progress: 'in_progress',
    complete: 'complete',
    clear: 'clear',
    consider: 'consider',
    dispute: 'dispute',
    expired: 'expired',
    suspended: 'suspended',
  };

  return statusMap[checkrStatus] || checkrStatus;
}
