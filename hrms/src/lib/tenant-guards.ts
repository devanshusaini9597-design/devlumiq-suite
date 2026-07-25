/**
 * Shared tenant isolation helpers for HRMS API routes.
 * Prefer these over ad-hoc findUnique+manual checks so payroll /
 * compensation / performance never leak across companyId boundaries.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export function requireCompanyId(
  companyId: string | null | undefined,
): { ok: true; companyId: string } | { ok: false; response: NextResponse } {
  if (!companyId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: no company assigned' },
        { status: 403 },
      ),
    };
  }
  return { ok: true, companyId };
}

export async function assertPayrollRunInCompany(
  runId: string,
  companyId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const tenant = requireCompanyId(companyId);
  if (!tenant.ok) return tenant;

  const run = await prisma.payrollRun.findFirst({
    where: { id: runId, companyId: tenant.companyId },
    select: { id: true },
  });
  if (!run) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Payroll run not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assertCompensationReviewInCompany(
  reviewId: string,
  companyId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const tenant = requireCompanyId(companyId);
  if (!tenant.ok) return tenant;

  const review = await prisma.compensationReview.findFirst({
    where: { id: reviewId, companyId: tenant.companyId },
    select: { id: true },
  });
  if (!review) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Compensation review not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assertPerformanceReviewInCompany(
  reviewId: string,
  companyId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const tenant = requireCompanyId(companyId);
  if (!tenant.ok) return tenant;

  const review = await prisma.performanceReview.findFirst({
    where: { id: reviewId, companyId: tenant.companyId },
    select: { id: true },
  });
  if (!review) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Performance review not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export async function assertEmployeeInCompany(
  employeeId: string,
  companyId: string | null | undefined,
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const tenant = requireCompanyId(companyId);
  if (!tenant.ok) return tenant;

  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, companyId: tenant.companyId },
    select: { id: true },
  });
  if (!employee) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Employee not found' }, { status: 404 }),
    };
  }
  return { ok: true };
}

export function notFound(entity = 'Resource'): NextResponse {
  return NextResponse.json({ error: `${entity} not found` }, { status: 404 });
}
