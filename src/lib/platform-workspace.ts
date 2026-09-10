/**
 * Aggregated workspace dashboard payload for the tenant portal.
 */
import { prisma } from '@/lib/blog-db';
import { callAppInternal } from '@/lib/platform-app-client';
import {
  getHubIntegrations,
  recentIntegrationActivity,
} from '@/lib/platform-integration-hub';

export async function getWorkspaceDashboard(platformTenantId: string) {
  const tenant = await prisma.platformTenant.findUnique({
    where: { id: platformTenantId },
    include: {
      users: {
        where: { isActive: true },
        select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
        take: 20,
      },
    },
  });
  if (!tenant) return null;

  const [ats, hrms, hub, activity] = await Promise.all([
    tenant.atsOrgId
      ? callAppInternal('ATS', `/api/platform/internal/tenants/${tenant.atsOrgId}`)
      : Promise.resolve(null),
    tenant.hrmsCompanyId
      ? callAppInternal('HRMS', `/api/platform/internal/tenants/${tenant.hrmsCompanyId}`)
      : Promise.resolve(null),
    getHubIntegrations(platformTenantId),
    recentIntegrationActivity(platformTenantId, 10),
  ]);

  const atsData = ats?.ok ? ats.data : null;
  const hrmsData = hrms?.ok ? hrms.data : null;

  const atsUsage = atsData?.usage || {};
  const hrmsUsage = hrmsData?.usage || {};

  const seatsUsed =
    (typeof atsUsage.activeUsers === 'number' ? atsUsage.activeUsers : 0) ||
    (typeof atsUsage.users === 'number' ? atsUsage.users : 0) ||
    tenant.users.length;
  const seatLimit =
    atsData?.subscription?.seats ??
    atsData?.limits?.maxUsers ??
    hrmsData?.limits?.maxUsers ??
    null;

  const health = {
    platform: 'healthy' as const,
    ats: ats?.ok ? ('healthy' as const) : tenant.atsOrgId ? ('degraded' as const) : ('unlinked' as const),
    hrms: hrms?.ok
      ? ('healthy' as const)
      : tenant.hrmsCompanyId
        ? ('degraded' as const)
        : ('unlinked' as const),
  };

  return {
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      isSuspended: tenant.isSuspended,
      atsPlan: tenant.atsPlan,
      hrmsPlan: tenant.hrmsPlan,
      createdAt: tenant.createdAt.toISOString(),
    },
    health,
    plan: {
      ats: atsData?.plan || tenant.atsPlan,
      hrms: hrmsData?.plan || tenant.hrmsPlan,
      display: tenant.atsPlan === tenant.hrmsPlan ? tenant.atsPlan : `${tenant.atsPlan} / ${tenant.hrmsPlan}`,
    },
    seats: {
      used: seatsUsed,
      limit: seatLimit,
    },
    metrics: {
      openJobs: typeof atsUsage.jobs === 'number' ? atsUsage.jobs : 0,
      candidates: typeof atsUsage.candidates === 'number' ? atsUsage.candidates : 0,
      employees:
        typeof hrmsUsage.employees === 'number'
          ? hrmsUsage.employees
          : typeof hrmsUsage.activeEmployees === 'number'
            ? hrmsUsage.activeEmployees
            : 0,
      users: seatsUsed,
    },
    apps: [
      {
        id: 'ats' as const,
        name: 'Applicant Tracking (ATS)',
        status: health.ats,
        plan: atsData?.plan || tenant.atsPlan,
        // Open via portal launcher so unreachable apps show a branded error (not Chrome ERR_FAILED).
        href: '/portal/open/ats',
        linked: !!tenant.atsOrgId,
        error: ats && !ats.ok ? ats.error : null,
      },
      {
        id: 'hrms' as const,
        name: 'Human Resources (HRMS)',
        status: health.hrms,
        plan: hrmsData?.plan || tenant.hrmsPlan,
        href: '/portal/open/hrms',
        linked: !!tenant.hrmsCompanyId,
        error: hrms && !hrms.ok ? hrms.error : null,
      },
    ],
    integrations: {
      connectedCount: hub.connectedCount,
      total: hub.integrations.length,
      liveSynced: hub.liveSynced,
      recent: hub.integrations.filter((i) => i.connected).slice(0, 6),
    },
    activity,
    members: tenant.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    })),
  };
}
