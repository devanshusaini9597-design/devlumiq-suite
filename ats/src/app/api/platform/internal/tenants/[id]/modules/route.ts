/**
 * GET  /api/platform/internal/tenants/[id]/modules — list module states
 * POST /api/platform/internal/tenants/[id]/modules — toggle a module
 *   Body: { module: string; enabled: boolean }
 *
 * Service-secret protected. Modules are opt-out by default (missing row =
 * enabled). Used by the landing Platform Command Center for per-tenant module
 * management. Enforcement lives in `assertModuleEnabled` (see lib/modules).
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';
import { ALL_MODULES, AtsModule } from '@/lib/modules';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const rows = await prisma.tenantModule.findMany({
    where: { companyId: id },
    select: { module: true, enabled: true, updatedAt: true },
  });
  const map = Object.fromEntries(rows.map((r) => [r.module, r]));

  return NextResponse.json({
    companyId: id,
    companyName: company.name,
    modules: ALL_MODULES.map((m) => ({
      module: m,
      enabled: map[m]?.enabled ?? true,
      updatedAt: map[m]?.updatedAt ?? null,
    })),
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const body = await request.json().catch(() => ({}));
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

  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!company) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

  const row = await prisma.tenantModule.upsert({
    where: { companyId_module: { companyId: id, module } },
    update: { enabled, updatedBy: 'platform' },
    create: { companyId: id, module, enabled, updatedBy: 'platform' },
    select: { module: true, enabled: true, updatedAt: true },
  });

  return NextResponse.json({ ok: true, companyId: id, companyName: company.name, ...row });
}
