import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { writeServerAudit } from '@/lib/server-audit';

/**
 * GET /api/hrms/export/data
 * GDPR-style tenant data export for HR admins — downloads company-scoped JSON.
 */
export async function GET(req: Request) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HR_ADMIN']);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { companyId } = auth;

  const [
    company,
    users,
    employees,
    departments,
    leaveRequests,
    attendance,
    documents,
    payrollRuns,
    auditLogs,
  ] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        subscriptionStatus: true,
        createdAt: true,
        maxEmployees: true,
        maxHrAdmins: true,
        maxStorageMb: true,
        storageUsedMb: true,
      },
    }),
    prisma.authUser.findMany({
      where: { companyId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    }),
    prisma.employee.findMany({
      where: { companyId },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        employmentStatus: true,
        dateOfJoining: true,
        departmentId: true,
        designationId: true,
        createdAt: true,
      },
    }),
    prisma.department.findMany({
      where: { companyId },
      select: { id: true, name: true, code: true },
    }),
    prisma.leaveRequest.findMany({
      where: { companyId },
      take: 5000,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.attendance.findMany({
      where: { companyId },
      take: 10000,
      orderBy: { date: 'desc' },
    }),
    prisma.document.findMany({
      where: { companyId },
      take: 2000,
    }),
    prisma.payrollRun.findMany({
      where: { companyId },
      take: 120,
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: { paySlips: { take: 500 } },
    }),
    prisma.auditLog.findMany({
      where: { companyId },
      take: 2000,
      orderBy: { performedAt: 'desc' },
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    exportVersion: 1,
    company,
    users,
    employees,
    departments,
    leaveRequests,
    attendance,
    documents,
    payrollRuns,
    auditLogs,
  };

  await writeServerAudit({
    companyId,
    authUserId: auth.authUser.id,
    action: 'EXPORT',
    module: 'Settings',
    entityType: 'Company',
    entityId: companyId,
    description: 'GDPR tenant data export downloaded',
  });

  const body = JSON.stringify(payload, null, 2);
  const filename = `hrms-export-${company?.slug ?? companyId}-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
