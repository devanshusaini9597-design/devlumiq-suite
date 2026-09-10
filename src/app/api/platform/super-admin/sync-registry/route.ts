/**
 * POST /api/platform/super-admin/sync-registry
 *
 * Backfills the central PlatformTenant registry from the ATS and HRMS apps so
 * the Command Center shows EVERY tenant — including companies created before
 * the unified bundle flow or directly inside an app.
 *
 * Matching strategy:
 *  - ATS tenant  → PlatformTenant.atsOrgId
 *  - HRMS tenant → PlatformTenant.hrmsCompanyId, linked to ATS via HRMS
 *    company.atsOrgId when present.
 *
 * Idempotent: existing tenants are updated (plan/suspend state), missing ones
 * are created. SUPER_ADMIN only.
 */
import { NextResponse } from 'next/server';
import { getPlatformSession } from '@/lib/platform-auth';
import { prisma } from '@/lib/blog-db';
import { callAppInternal } from '@/lib/platform-app-client';
import { recordAudit } from '@/lib/platform-audit';

function slugify(name: string, suffix: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'tenant';
  return `${base}-${suffix}`;
}

export async function POST() {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [atsRes, hrmsRes] = await Promise.all([
    callAppInternal<{ tenants: any[] }>('ATS', '/api/platform/internal/tenants'),
    callAppInternal<{ tenants: any[] }>('HRMS', '/api/platform/internal/tenants'),
  ]);

  const atsTenants = atsRes.ok ? atsRes.data?.tenants ?? [] : [];
  const hrmsTenants = hrmsRes.ok ? hrmsRes.data?.tenants ?? [] : [];

  let created = 0;
  let updated = 0;

  // Index HRMS tenants by their linked ATS org id for pairing.
  const hrmsByAtsOrg = new Map<string, any>();
  const hrmsUnlinked: any[] = [];
  for (const h of hrmsTenants) {
    if (h.atsOrgId) hrmsByAtsOrg.set(h.atsOrgId, h);
    else hrmsUnlinked.push(h);
  }

  // 1) ATS tenants (pair with HRMS when linked)
  for (const a of atsTenants) {
    const paired = hrmsByAtsOrg.get(a.orgId);
    const existing = await prisma.platformTenant.findFirst({
      where: {
        OR: [
          { atsOrgId: a.orgId },
          ...(paired ? [{ hrmsCompanyId: paired.companyId }] : []),
        ],
      },
    });

    if (existing) {
      await prisma.platformTenant.update({
        where: { id: existing.id },
        data: {
          atsOrgId: a.orgId,
          hrmsCompanyId: existing.hrmsCompanyId ?? paired?.companyId ?? null,
          atsPlan: a.plan ?? existing.atsPlan,
          hrmsPlan: paired?.plan ?? existing.hrmsPlan,
          isSuspended: a.isSuspended || (paired?.isSuspended ?? false),
        },
      });
      updated++;
    } else {
      await prisma.platformTenant.create({
        data: {
          name: a.name,
          slug: slugify(a.name, a.orgId.slice(0, 8)),
          atsOrgId: a.orgId,
          hrmsCompanyId: paired?.companyId ?? null,
          atsPlan: a.plan ?? 'FREE',
          hrmsPlan: paired?.plan ?? 'FREE',
          isSuspended: a.isSuspended || (paired?.isSuspended ?? false),
        },
      });
      created++;
    }
    if (paired) hrmsByAtsOrg.delete(a.orgId);
  }

  // 2) HRMS tenants not paired to any ATS org
  const remainingHrms = [...hrmsByAtsOrg.values(), ...hrmsUnlinked];
  for (const h of remainingHrms) {
    const existing = await prisma.platformTenant.findFirst({
      where: { hrmsCompanyId: h.companyId },
    });
    if (existing) {
      await prisma.platformTenant.update({
        where: { id: existing.id },
        data: { hrmsPlan: h.plan ?? existing.hrmsPlan, isSuspended: h.isSuspended || existing.isSuspended },
      });
      updated++;
    } else {
      await prisma.platformTenant.create({
        data: {
          name: h.name,
          slug: slugify(h.name, h.companyId.slice(0, 8)),
          atsOrgId: h.atsOrgId ?? null,
          hrmsCompanyId: h.companyId,
          atsPlan: 'FREE',
          hrmsPlan: h.plan ?? 'FREE',
          isSuspended: h.isSuspended ?? false,
        },
      });
      created++;
    }
  }

  await recordAudit({
    action: 'registry_synced',
    actor: session,
    metadata: {
      created,
      updated,
      atsCount: atsTenants.length,
      hrmsCount: hrmsTenants.length,
      atsError: atsRes.ok ? null : atsRes.error,
      hrmsError: hrmsRes.ok ? null : hrmsRes.error,
    },
  });

  return NextResponse.json({
    ok: true,
    created,
    updated,
    atsCount: atsTenants.length,
    hrmsCount: hrmsTenants.length,
    atsError: atsRes.ok ? null : atsRes.error,
    hrmsError: hrmsRes.ok ? null : hrmsRes.error,
  });
}
