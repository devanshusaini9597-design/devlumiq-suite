import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

const DEFAULT_CHECKLIST = [
  { id: '1', title: 'Submit resignation letter', category: 'DOCUMENTATION', status: 'PENDING', dueDate: null },
  { id: '2', title: 'Handover knowledge documentation', category: 'KNOWLEDGE_TRANSFER', status: 'PENDING', dueDate: null },
  { id: '3', title: 'Return laptop & accessories', category: 'ASSET_RETURN', status: 'PENDING', dueDate: null },
  { id: '4', title: 'Return access card & keys', category: 'ASSET_RETURN', status: 'PENDING', dueDate: null },
  { id: '5', title: 'Revoke system access', category: 'ACCESS_REVOKE', status: 'PENDING', dueDate: null },
  { id: '6', title: 'Complete exit interview', category: 'EXIT_INTERVIEW', status: 'PENDING', dueDate: null },
  { id: '7', title: 'Full & final settlement clearance', category: 'CLEARANCE', status: 'PENDING', dueDate: null },
  { id: '8', title: 'Collect experience & relieving letters', category: 'DOCUMENTATION', status: 'PENDING', dueDate: null },
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const employeeId = searchParams.get('employeeId') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const skip = (page - 1) * limit;

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (employeeId) where.employeeId = employeeId;
    where.employee = { ...(where.employee as object || {}), companyId };

    const [records, total] = await Promise.all([
      prisma.offboardingRecord.findMany({
        where,
        include: {
          employee: {
            select: {
              id: true, firstName: true, lastName: true, employeeCode: true,
              department: { select: { name: true } },
              designation: { select: { title: true } },
            },
          },
        },
        orderBy: { exitDate: 'asc' },
        skip,
        take: limit,
      }),
      prisma.offboardingRecord.count({ where }),
    ]);

    return NextResponse.json({ data: records, total, page, limit });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch offboarding records' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { employeeId, exitDate, exitType, reason, noticePeriodDays, lastWorkingDate, hrPartnerId, notes } = body;

    if (!employeeId || !exitDate || !exitType) {
      return NextResponse.json({ error: 'employeeId, exitDate, exitType are required' }, { status: 400 });
    }

    if (companyId) {
      const emp = await prisma.employee.findFirst({
        where: { id: employeeId, companyId },
      });
      if (!emp) {
        return NextResponse.json({ error: 'Employee not found in this company' }, { status: 404 });
      }
    }

    const record = await prisma.offboardingRecord.create({
      data: {
        employee: { connect: { id: employeeId } },
        company: { connect: { id: companyId } },
        exitDate: new Date(exitDate),
        exitType,
        reason: reason?.trim() || null,
        noticePeriodDays: noticePeriodDays ? parseInt(noticePeriodDays) : null,
        lastWorkingDate: lastWorkingDate ? new Date(lastWorkingDate) : null,
        hrPartnerId: hrPartnerId || null,
        notes: notes?.trim() || null,
        checklist: JSON.stringify(DEFAULT_CHECKLIST),
        totalTasks: DEFAULT_CHECKLIST.length,
        completedTasks: 0,
        progressPercentage: 0,
      },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: record }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create offboarding record' }, { status: 500 });
  }
}
