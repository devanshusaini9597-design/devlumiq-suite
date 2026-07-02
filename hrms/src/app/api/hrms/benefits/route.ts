import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId') || '';
    const type = searchParams.get('type') || '';
    const activeOnly = searchParams.get('activeOnly') !== 'false';

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const [plans, enrollments] = await Promise.all([
      prisma.benefitPlan.findMany({
        where: { ...(activeOnly && { isActive: true }), ...(type && { type }), companyId },
        include: { _count: { select: { enrollments: true } } },
        orderBy: { name: 'asc' },
      }),
      employeeId
        ? prisma.benefitEnrollment.findMany({
            where: { employeeId, plan: { companyId } },
            include: { plan: true },
            orderBy: { enrolledAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({ data: plans, enrollments });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch benefits' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { action } = body;

    if (action === 'enroll') {
      const { employeeId, planId, notes } = body;
      if (!employeeId || !planId) return NextResponse.json({ error: 'employeeId and planId required' }, { status: 400 });

      const enrollment = await prisma.benefitEnrollment.upsert({
        where: { employeeId_planId: { employeeId, planId } },
        create: { employeeId, planId, status: 'ACTIVE', notes: notes || null, companyId },
        update: { status: 'ACTIVE', notes: notes || null },
        include: { plan: true },
      });
      return NextResponse.json({ data: enrollment }, { status: 201 });
    }

    // Create new plan
    const { name, type, provider, description, coverageAmount, premiumEmployee, premiumEmployer, eligibility } = body;
    if (!name?.trim() || !type) return NextResponse.json({ error: 'name and type required' }, { status: 400 });

    const plan = await prisma.benefitPlan.create({
      data: {
        company: { connect: { id: companyId } },
        name: name.trim(),
        type,
        provider: provider || null,
        description: description?.trim() || null,
        coverageAmount: coverageAmount ? parseFloat(coverageAmount) : null,
        premiumEmployee: premiumEmployee ? parseFloat(premiumEmployee) : null,
        premiumEmployer: premiumEmployer ? parseFloat(premiumEmployer) : null,
        eligibility: eligibility ? JSON.stringify(eligibility) : null,
      },
    });
    return NextResponse.json({ data: plan }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process benefit request' }, { status: 500 });
  }
}
