import bcrypt from 'bcryptjs';
import { prisma } from './blog-db';
import { getAtsInternalUrl, getHrmsInternalUrl } from './platform-urls';

const PLATFORM_SECRET = () => process.env.PLATFORM_SERVICE_SECRET || '';

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function provisionAts(opts: { companyName: string; email: string; password: string; name: string; plan: string }) {
  const atsUrl = getAtsInternalUrl();
  if (!atsUrl) {
    throw new Error('ATS application URL is not configured. Ask your platform operator to set NEXT_PUBLIC_ATS_URL.');
  }
  let res: Response;
  try {
    res = await fetch(`${atsUrl}/api/platform/internal/provision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-service-secret': PLATFORM_SECRET(),
      },
      body: JSON.stringify(opts),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      'Unable to reach the ATS application to create your workspace. Check that ATS is online, then try again.',
    );
  }
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (!res.ok) {
    throw new Error(
      data.error ||
        'We could not create the ATS workspace. Please try again or contact your platform operator.',
    );
  }
  return data as { orgId: string; userId: string };
}

async function provisionHrms(opts: { companyName: string; email: string; password: string; name: string; atsOrgId: string; plan: string }) {
  const hrmsUrl = getHrmsInternalUrl();
  if (!hrmsUrl) {
    throw new Error('HRMS application URL is not configured. Ask your platform operator to set NEXT_PUBLIC_HRMS_URL.');
  }
  let res: Response;
  try {
    res = await fetch(`${hrmsUrl}/api/platform/internal/provision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-service-secret': PLATFORM_SECRET(),
      },
      body: JSON.stringify(opts),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      'Unable to reach the HRMS application to create your workspace. Check that HRMS is online, then try again.',
    );
  }
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (!res.ok) {
    throw new Error(
      data.error ||
        'We could not create the HRMS workspace. Please try again or contact your platform operator.',
    );
  }
  return data as { companyId: string; userId: string };
}

async function rollbackAts(orgId: string) {
  const atsUrl = getAtsInternalUrl();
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
  const hrmsUrl = getHrmsInternalUrl();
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

const VALID_PLANS = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];
function normalizePlan(plan: string | undefined): string {
  const p = String(plan || 'FREE').toUpperCase();
  return VALID_PLANS.includes(p) ? p : 'FREE';
}

export async function provisionUnifiedTenant(opts: {
  companyName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  atsPlan?: string;
  hrmsPlan?: string;
  /** Public /register may attach the first workspace to the bootstrap operator email. */
  allowOperatorEmail?: boolean;
  mustChangePassword?: boolean;
}): Promise<ProvisionResult> {
  const email = opts.email.toLowerCase().trim();
  const name = `${opts.firstName} ${opts.lastName}`.trim();
  const atsPlan = normalizePlan(opts.atsPlan);
  const hrmsPlan = normalizePlan(opts.hrmsPlan);
  const allowOperatorEmail = opts.allowOperatorEmail !== false;

  const { ensurePlatformSchema } = await import('./ensure-platform-schema');
  await ensurePlatformSchema();

  const existing = await prisma.platformUser.findUnique({ where: { email } });
  if (existing) {
    if (existing.role === 'SUPER_ADMIN' && !allowOperatorEmail) {
      throw new Error(
        'Use the customer\'s work email, not the Super Admin operator email.',
      );
    }
    // Same email used for /setup: allow attaching the first company workspace to it.
    if (existing.role === 'SUPER_ADMIN' && !existing.platformTenantId) {
      // continue below — provision ATS/HRMS and link tenant to this user
    } else if (existing.role === 'SUPER_ADMIN') {
      throw new Error(
        'A company workspace is already linked to this email. Sign in from Workspace login to open it.',
      );
    } else {
      throw new Error(
        'An account with this email already exists. Sign in with that email, or use a different address to create a new workspace.',
      );
    }
  }

  if (!opts.companyName.trim() || opts.companyName.trim().length < 2) {
    throw new Error('Please provide a valid organization name.');
  }
  if (!opts.firstName.trim() || !opts.lastName.trim()) {
    throw new Error('Please provide a valid first and last name.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please provide a valid work email address.');
  }
  if (opts.password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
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
      plan: atsPlan,
    });

    hrmsResult = await provisionHrms({
      companyName: opts.companyName,
      email,
      password: opts.password,
      name,
      atsOrgId: atsResult.orgId,
      plan: hrmsPlan,
    });

    const slug = `${slugify(opts.companyName)}-${Date.now()}`;
    const passwordHash = await bcrypt.hash(opts.password, 12);

    const tenant = await prisma.platformTenant.create({
      data: {
        name: opts.companyName.trim(),
        slug,
        atsOrgId: atsResult.orgId,
        hrmsCompanyId: hrmsResult.companyId,
        atsPlan,
        hrmsPlan,
      },
    });

    let user;
    if (existing?.role === 'SUPER_ADMIN' && !existing.platformTenantId) {
      // Link the install admin email to this company workspace (keeps Command Center access).
      user = await prisma.platformUser.update({
        where: { id: existing.id },
        data: {
          name: name || existing.name,
          passwordHash,
          platformTenantId: tenant.id,
          atsUserId: atsResult.userId,
          hrmsAuthUserId: hrmsResult.userId,
        },
      });
    } else {
      user = await prisma.platformUser.create({
        data: {
          email,
          name,
          passwordHash,
          role: 'OWNER',
          platformTenantId: tenant.id,
          atsUserId: atsResult.userId,
          hrmsAuthUserId: hrmsResult.userId,
          mustChangePassword: opts.mustChangePassword === true,
        },
      });
    }

    await prisma.platformTenant.update({
      where: { id: tenant.id },
      data: { ownerUserId: user.id },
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
