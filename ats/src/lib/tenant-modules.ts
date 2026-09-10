/**
 * Server-side per-tenant module enforcement.
 *
 * The Platform Command Center (landing Super Admin) lets an operator toggle
 * modules per tenant (stored in TenantModule). This makes that toggle real:
 * routes call assertModuleEnabled() so a disabled module is blocked at the API,
 * not just hidden in the UI.
 *
 * Opt-out default: a missing TenantModule row means the module is enabled.
 */
import { NextResponse } from 'next/server';
import { prisma } from './prisma';
import { AtsModule } from './modules';

export async function isModuleEnabled(orgId: string, module: AtsModule): Promise<boolean> {
  if (!orgId) return true;
  const row = await prisma.tenantModule.findUnique({
    where: { companyId_module: { companyId: orgId, module } },
    select: { enabled: true },
  });
  return row?.enabled ?? true; // opt-out default
}

/**
 * Returns a 403 NextResponse if the module is disabled for this tenant,
 * otherwise null. Use at the top of a route handler:
 *
 *   const gate = await assertModuleEnabled(orgId, 'PREMIUM_AI');
 *   if (gate) return gate;
 */
export async function assertModuleEnabled(
  orgId: string,
  module: AtsModule,
): Promise<NextResponse | null> {
  const enabled = await isModuleEnabled(orgId, module);
  if (enabled) return null;
  return NextResponse.json(
    {
      error: 'This module has been disabled for your organization by the platform administrator.',
      code: 'MODULE_DISABLED',
      module,
    },
    { status: 403 },
  );
}
