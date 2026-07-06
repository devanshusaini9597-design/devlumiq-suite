/**
 * Atomic tenant provisioning across ATS + HRMS with platform registry.
 */
import bcrypt from 'bcryptjs';
import { prisma } from './blog-db';

const PLATFORM_SECRET = () =>
  process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET || '';

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function provisionAts(opts: { companyName: string; email: string; password: string; name: string }) {
  const atsUrl = process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL || 'http://localhost:3001';
  const res = await fetch(`${atsUrl}/api/platform/internal/provision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-platform-service-secret': PLATFORM_SECRET(),
    },
    body: JSON.stringify(opts),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `ATS provision failed (${res.status})`);
  }
  return data as { orgId: string; userId: string };
}

async function provisionHrms(opts: { companyName: string; email: string; password: string; name: string; atsOrgId: string }) {
  const hrmsUrl = process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL || 'http://localhost:3002';
  const res = await fetch(`${hrmsUrl}/api/platform/internal/provision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-platform-service-secret': PLATFORM_SECRET(),
    },
    body: JSON.stringify(opts),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HRMS provision failed (${res.status})`);
  }
  return data as { companyId: string; userId: string };
}

async function rollbackAts(orgId: string) {
  const atsUrl = process.env.ATS_INTERNAL_URL || process.env.NEXT_PUBLIC_ATS_URL || 'http://localhost:3001';
  await fetch(`${atsUrl}/api/platform/internal/provision`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-platform-service-secret': PLATFORM_SECRET(),
    },
    body: JSON.stringify({ orgId }),
  }).catch(() => {});
}

async function rollbackHrms(companyId: string) {
  const hrmsUrl = process.env.HRMS_INTERNAL_URL || process.env.NEXT_PUBLIC_HRMS_URL || 'http://localhost:3002';
  await fetch(`${hrmsUrl}/api/platform/internal/provision`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-platform-service-secret': PLATFORM_SECRET(),
    },
    body: JSON.stringify({ companyId }),
  }).catch(() => {});
}

export interface ProvisionResult {
  platformTenantId: string;
  platformUserId: string;
  atsOrgId: string;
  hrmsCompanyId: string;
  atsUserId: string;
  hrmsAuthUserId: string;
}

export async function provisionUnifiedTenant(opts: {
  companyName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}): Promise<ProvisionResult> {
  const email = opts.email.toLowerCase().trim();
  const name = `${opts.firstName} ${opts.lastName}`.trim();

  const existing = await prisma.platformUser.findUnique({ where: { email } });
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  if (!PLATFORM_SECRET()) {
    throw new Error('Platform provisioning is not configured (PLATFORM_SERVICE_SECRET missing).');
  }

  let atsResult: { orgId: string; userId: string } | null = null;
  let hrmsResult: { companyId: string; userId: string } | null = null;

  try {
    atsResult = await provisionAts({
      companyName: opts.companyName,
      email,
      password: opts.password,
      name,
    });

    hrmsResult = await provisionHrms({
      companyName: opts.companyName,
      email,
      password: opts.password,
      name,
      atsOrgId: atsResult.orgId,
    });

    const slug = `${slugify(opts.companyName)}-${Date.now()}`;
    const passwordHash = await bcrypt.hash(opts.password, 12);

    const tenant = await prisma.platformTenant.create({
      data: {
        name: opts.companyName.trim(),
        slug,
        atsOrgId: atsResult.orgId,
        hrmsCompanyId: hrmsResult.companyId,
      },
    });

    const user = await prisma.platformUser.create({
      data: {
        email,
        name,
        passwordHash,
        role: 'TENANT_ADMIN',
        platformTenantId: tenant.id,
        atsUserId: atsResult.userId,
        hrmsAuthUserId: hrmsResult.userId,
      },
    });

    return {
      platformTenantId: tenant.id,
      platformUserId: user.id,
      atsOrgId: atsResult.orgId,
      hrmsCompanyId: hrmsResult.companyId,
      atsUserId: atsResult.userId,
      hrmsAuthUserId: hrmsResult.userId,
    };
  } catch (err) {
    if (atsResult?.orgId) await rollbackAts(atsResult.orgId);
    if (hrmsResult?.companyId) await rollbackHrms(hrmsResult.companyId);
    throw err;
  }
}
