import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforcePlanFeature } from '@/lib/plan-gate';
import { recordUsage } from '@/lib/usage-meter';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId') || '';
    const cycleYear = searchParams.get('cycleYear') ? parseInt(searchParams.get('cycleYear')!, 10) : undefined;
    const status = searchParams.get('status') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const skip = (page - 1) * limit;

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, 'compensation');
    if (blocked) return blocked;
    void recordUsage(companyId, 'api_calls');

    const where: Record<string, unknown> = {};
    if (employeeId) where.employee = { id: employeeId, companyId };
    if (cycleYear) where.cycleYear = cycleYear;
    if (status) where.status = status;
    if (!employeeId) where.employee = { ...(where.employee as object || {}), companyId };

    const [reviews, total] = await Promise.all([
      prisma.compensationReview.findMany({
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
        orderBy: [{ cycleYear: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.compensationReview.count({ where }),
    ]);

    return NextResponse.json({ data: reviews, total, page, limit });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch compensation reviews' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const body = await request.json();
    const { employeeId, cycleYear, cycleLabel, currentSalary, proposedSalary, incrementPct, bonus, bonusType, bonusReason, notes } = body;

    if (!employeeId || !cycleYear || !cycleLabel || !currentSalary) {
      return NextResponse.json({ error: 'employeeId, cycleYear, cycleLabel, currentSalary required' }, { status: 400 });
    }

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const blocked = await enforcePlanFeature(companyId, 'compensation');
    if (blocked) return blocked;
    void recordUsage(companyId, 'api_calls');

    // Verify employee belongs to company
    const emp = await prisma.employee.findFirst({
      where: { id: employeeId, companyId },
    });
    if (!emp) {
      return NextResponse.json({ error: 'Employee not found in this company' }, { status: 404 });
    }

    const review = await prisma.compensationReview.create({
      data: {
        employee: { connect: { id: employeeId } },
        company: { connect: { id: companyId } },
        cycleYear: parseInt(cycleYear),
        cycleLabel: cycleLabel.trim(),
        currentSalary: parseFloat(currentSalary),
        proposedSalary: proposedSalary ? parseFloat(proposedSalary) : null,
        incrementPct: incrementPct ? parseFloat(incrementPct) : null,
        bonus: bonus ? parseFloat(bonus) : null,
        bonusType: bonusType || null,
        bonusReason: bonusReason?.trim() || null,
        notes: notes?.trim() || null,
        status: 'DRAFT',
      },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: review }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create compensation review' }, { status: 500 });
  }
}
