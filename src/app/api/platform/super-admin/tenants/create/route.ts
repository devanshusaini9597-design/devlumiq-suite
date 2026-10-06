/**
 * POST /api/platform/super-admin/tenants/create
 * Operator-provisioned customer: ATS + HRMS + portal admin in one step.
 * Unlike public /register, paid plans are allowed here (no Stripe required).
 */
import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getPlatformSession } from '@/lib/platform-auth';
import { provisionUnifiedTenant } from '@/lib/platform-provision';
import { recordAudit } from '@/lib/platform-audit';
import { prisma } from '@/lib/blog-db';
import { jsonWithRequestId } from '@/lib/request-id';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

const VALID = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

function normalizePlan(raw: unknown): string {
  const p = String(raw || 'FREE').toUpperCase();
  return VALID.includes(p) ? p : 'FREE';
}

function generatePassword(): string {
  const raw = randomBytes(18).toString('base64url');
  return `${raw.slice(0, 10)}A9`;
}

export async function POST(request: NextRequest) {
  const session = await getPlatformSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return jsonWithRequestId(request, { error: 'Forbidden' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`ops-create-tenant:${session.id}:${ip}`, 20, 60 * 60 * 1000);
  if (!limited.success) {
    return jsonWithRequestId(request, { error: 'Too many tenant creates. Try again later.' }, { status: 429 });
  }

  const body = await request.json().catch(() => ({}));
  const companyName = String(body.companyName || '').trim();
  const firstName = String(body.firstName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  let password = String(body.password || '');
  const generated = !password;
  if (generated) password = generatePassword();

  const atsPlan = normalizePlan(body.atsPlan);
  const hrmsPlan = normalizePlan(body.hrmsPlan);

  if (companyName.length < 2 || firstName.length < 1 || lastName.length < 1) {
    return jsonWithRequestId(
      request,
      { error: 'Organization name, first name, and last name are required.' },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonWithRequestId(request, { error: 'A valid customer work email is required.' }, { status: 400 });
  }
  if (password.length < 8) {
    return jsonWithRequestId(request, { error: 'Admin password must be at least 8 characters.' }, { status: 400 });
  }

  try {
    const { ensurePlatformSchema } = await import('@/lib/ensure-platform-schema');
    await ensurePlatformSchema();
    const result = await provisionUnifiedTenant({
      companyName,
      email,
      password,
      firstName,
      lastName,
      atsPlan,
      hrmsPlan,
      allowOperatorEmail: false,
      mustChangePassword: generated,
    });

    await prisma.platformUser.update({
      where: { id: result.platformUserId },
      data: { mustChangePassword: generated },
    }).catch(() => {});

    await recordAudit({
      action: 'tenant_created',
      actor: session,
      targetTenantId: result.platformTenantId,
      targetTenantName: companyName,
      metadata: {
        email,
        atsPlan,
        hrmsPlan,
        atsOrgId: result.atsOrgId,
        hrmsCompanyId: result.hrmsCompanyId,
        generatedPassword: generated,
      },
    });

    return jsonWithRequestId(request, {
      ok: true,
      tenantId: result.platformTenantId,
      atsOrgId: result.atsOrgId,
      hrmsCompanyId: result.hrmsCompanyId,
      adminEmail: email,
      temporaryPassword: generated ? password : undefined,
      mustChangePassword: generated,
      message: `${companyName} is provisioned in ATS and HRMS.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Could not create tenant.';
    return jsonWithRequestId(request, { error: message }, { status: 400 });
  }
}
