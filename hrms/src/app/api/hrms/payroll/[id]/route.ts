import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { assertPayrollRunInCompany } from '@/lib/tenant-guards';
import { enforceModuleForRequest } from '@/lib/module-guard';

function parseProcessingState(raw: string | null | undefined) {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

function serializeRun(run: any) {
  const state = parseProcessingState(run.processingState);
  const { processingState, ...rest } = run;
  return { ...rest, ...state };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;
    const { id } = await params;
    const tenant = await assertPayrollRunInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    const run = await prisma.payrollRun.findFirst({
      where: { id, companyId },
      include: { _count: { select: { paySlips: true } } },
    });
    if (!run) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ data: serializeRun(run) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;
    const { id } = await params;
    const body = await request.json();

    const tenant = await assertPayrollRunInCompany(id, companyId);
    if (!tenant.ok) return tenant.response;

    const run = await prisma.payrollRun.findFirst({ where: { id, companyId } });
    if (!run) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const updated = await prisma.payrollRun.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
      },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
