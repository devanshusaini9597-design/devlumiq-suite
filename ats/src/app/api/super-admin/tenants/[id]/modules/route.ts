/**
 * GET  /api/super-admin/tenants/[id]/modules  — list all module states for a tenant
 * POST /api/super-admin/tenants/[id]/modules  — enable or disable a module
 *
 * Body: { module: string; enabled: boolean }
 *
 * Modules are opt-out by default — a missing TenantModule row means the module
 * is enabled. This avoids needing to seed rows for every tenant on creation.
 *
 * Requires SUPER_ADMIN role.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';

// The full set of toggleable modules.
export const ALL_MODULES = [
  'PREMIUM_AI',         // AI scoring, resume parsing, smart search
  'BACKGROUND_CHECKS',  // Checkr integration
  'ESIGNATURE',         // DocuSign integration
  'ASSESSMENTS',        // Candidate assessment module
  'REFERRALS',          // Employee referral programme
  'ANALYTICS',          // Reports & analytics dashboard
  'JOB_BOARDS',         // Premium job board posting
  'WHATSAPP',           // WhatsApp messaging integration
] as const;

export type AtsModule = (typeof ALL_MODULES)[number];

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET — return current module states for a tenant.
 * Any module not in the DB is returned as enabled: true (opt-out default).
 */
export const GET = withSuperAdmin(async (_req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  const rows = await prisma.tenantModule.findMany({
    where: { companyId: id },
    select: { module: true, enabled: true, updatedAt: true, updatedBy: true },
  });

  const moduleMap = Object.fromEntries(rows.map((r) => [r.module, r]));

  const modules = ALL_MODULES.map((mod) => ({
    module: mod,
    enabled: moduleMap[mod]?.enabled ?? true, // opt-out default
    updatedAt: moduleMap[mod]?.updatedAt ?? null,
    updatedBy: moduleMap[mod]?.updatedBy ?? null,
  }));

  return NextResponse.json({ companyId: id, companyName: company.name, modules });
});

/**
 * POST — toggle a single module for the tenant.
 * Body: { module: string; enabled: boolean }
 */
export const POST = withSuperAdmin(async (req: NextRequest, ctx: Ctx, session) => {
  const { id } = await ctx.params;

  const body = await req.json().catch(() => ({}));
  const { module, enabled } = body as { module?: string; enabled?: boolean };

  if (!module || !ALL_MODULES.includes(module as AtsModule)) {
    return NextResponse.json(
      { error: `Invalid module. Valid values: ${ALL_MODULES.join(', ')}` },
      { status: 400 },
    );
  }
  if (typeof enabled !== 'boolean') {
    return NextResponse.json({ error: '`enabled` must be a boolean' }, { status: 400 });
  }

  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!company) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  // Upsert — create if not exists, update if exists
  const row = await prisma.tenantModule.upsert({
    where: { companyId_module: { companyId: id, module } },
    update: { enabled, updatedBy: session.userId },
    create: { companyId: id, module, enabled, updatedBy: session.userId },
    select: { module: true, enabled: true, updatedAt: true },
  });

  return NextResponse.json({
    ok: true,
    companyId: id,
    companyName: company.name,
    ...row,
  });
});
