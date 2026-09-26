import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';
import { allowIntegrationStubs } from '@/lib/integration-stubs';
import { checkrApiJson } from '@/lib/checkr-client';
import { resolveCheckrApiKey } from '@/lib/org-credentials';
import { assertModuleEnabled } from '@/lib/tenant-modules';

async function callCheckrApi(
  organizationId: string,
  candidate: { name: string },
  email: string | null,
  checkTypes: string[],
): Promise<string> {
  const [firstName, ...rest] = candidate.name.trim().split(' ');
  const lastName = rest.join(' ') || firstName;

  const { id: checkrCandidateId } = await checkrApiJson<{ id: string }>(organizationId, '/candidates', {
    method: 'POST',
    body: JSON.stringify({
      first_name: firstName,
      last_name: lastName,
      ...(email ? { email } : {}),
    }),
  });

  const pkg = checkTypes.includes('employment') ? 'driver_standard' : 'tasker_standard';
  const { id: reportId } = await checkrApiJson<{ id: string }>(organizationId, '/reports', {
    method: 'POST',
    body: JSON.stringify({ package: pkg, candidate_id: checkrCandidateId }),
  });
  return reportId;
}

export const POST = withOrgPermission('RUN_BACKGROUND_CHECKS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const moduleGate = await assertModuleEnabled(session.organizationId!, 'BACKGROUND_CHECKS');
    if (moduleGate) return moduleGate;
    const {
      candidateId,
      applicationId,
      requestedById,
      checkTypes = ['criminal', 'employment', 'education'],
      packageType,
      notes,
    } = await request.json();

    const ownership = await assertCandidateInOrg(candidateId, session.organizationId);
    if (!ownership.ok) return ownership.response;

    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, organizationId: session.organizationId! },
    });
    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    const bgCheck = await prisma.backgroundCheck.create({
      data: {
        candidateId,
        applicationId,
        provider: 'CHECKR',
        status: 'pending',
        requestedById: session.id,
        checkTypes: Array.isArray(checkTypes) ? checkTypes : ['criminal', 'employment'],
        packageType: typeof packageType === 'string' ? packageType : null,
        notes: typeof notes === 'string' ? notes : null,
        consentObtained: true,
      },
    });

    const apiKey = await resolveCheckrApiKey(session.organizationId);
    let externalId: string;
    if (apiKey) {
      try {
        externalId = await callCheckrApi(
          session.organizationId!,
          candidate,
          candidate.email ?? null,
          checkTypes,
        );
      } catch (checkrErr) {
        console.error('[Checkr] API call failed:', checkrErr);
        if (!allowIntegrationStubs()) {
          await prisma.backgroundCheck.update({
            where: { id: bgCheck.id },
            data: { status: 'failed' as any },
          });
          return NextResponse.json(
            {
              error:
                'Checkr API call failed. Verify your org Checkr API key in Settings → Integrations.',
            },
            { status: 502 },
          );
        }
        externalId = `stub-${Date.now()}`;
      }
    } else if (allowIntegrationStubs()) {
      externalId = `stub-${Date.now()}`;
    } else {
      await prisma.backgroundCheck.update({
        where: { id: bgCheck.id },
        data: { status: 'failed' as any },
      });
      return NextResponse.json(
        {
          error:
            'Checkr is not configured. Add your Checkr API key under Settings → Integrations or API Keys (BYOK). Stubs are disabled in production.',
        },
        { status: 503 },
      );
    }

    await prisma.backgroundCheck.update({
      where: { id: bgCheck.id },
      data: { externalId },
    });

    return NextResponse.json({
      success: true,
      backgroundCheckId: bgCheck.id,
      message: 'Background check initiated',
    });
  } catch (error) {
    console.error('Error initiating background check:', error);
    return NextResponse.json({ error: 'Failed to initiate check' }, { status: 500 });
  }
});

export const GET = withOrg(async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');
    const orgId = session.organizationId!;

    if (candidateId) {
      const ownership = await assertCandidateInOrg(candidateId, orgId);
      if (!ownership.ok) return ownership.response;
    }

    const checks = await prisma.backgroundCheck.findMany({
      where: {
        candidate: { organizationId: orgId },
        ...(candidateId ? { candidateId } : {}),
      },
      include: {
        candidate: { select: { id: true, name: true, email: true } },
        application: { select: { job: { select: { title: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(checks);
  } catch (error) {
    console.error('Error fetching background checks:', error);
    return NextResponse.json({ error: 'Failed to fetch checks' }, { status: 500 });
  }
});

export const PATCH = withOrgPermission('RUN_BACKGROUND_CHECKS', async (request: NextRequest, _ctx, session: SessionUser) => {
  try {
    const payload = await request.json();
    const { event, data } = payload;
    const orgId = session.organizationId!;

    if (event === 'report.completed' && data?.candidate_id) {
      const result = await prisma.backgroundCheck.updateMany({
        where: {
          externalId: data.candidate_id,
          candidate: { organizationId: orgId },
        },
        data: {
          status: 'complete',
          completedAt: new Date(),
          resultSummary: data.adjudication,
          rawResults: {
            reportId: data.id,
            adjudication: data.adjudication,
            status: data.status,
          },
        },
      });
      if (result.count === 0) {
        return NextResponse.json({ error: 'Background check not found' }, { status: 404 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating background check:', error);
    return NextResponse.json({ error: 'Failed to update check' }, { status: 500 });
  }
});
