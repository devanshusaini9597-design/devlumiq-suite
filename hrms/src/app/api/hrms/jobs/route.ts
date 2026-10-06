import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforceModuleForRequest } from '@/lib/module-guard';

export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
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
    where.companyId = companyId;

    const [postings, total] = await Promise.all([
      prisma.internalJobPosting.findMany({
        where,
        include: {
          _count: { select: { applications: true } },
          applications: employeeId ? { where: { employeeId }, select: { id: true, status: true } } : false,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.internalJobPosting.count({ where }),
    ]);

    return NextResponse.json({ data: postings, total, page, limit });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch job postings' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { action } = body;

    if (action === 'apply') {
      const { postingId, employeeId, coverNote } = body;
      if (!postingId || !employeeId) return NextResponse.json({ error: 'postingId and employeeId required' }, { status: 400 });

      const application = await prisma.internalApplication.upsert({
        where: { postingId_employeeId: { postingId, employeeId } },
        create: { postingId, employeeId, coverNote: coverNote || null, status: 'APPLIED', companyId },
        update: { status: 'APPLIED', coverNote: coverNote || null },
      });
      return NextResponse.json({ data: application }, { status: 201 });
    }

    const { title, departmentId, description, requirements, salaryRange, location, employmentType = 'FULL_TIME', closingDate, createdById } = body;
    if (!title?.trim() || !description?.trim() || !createdById) {
      return NextResponse.json({ error: 'title, description, createdById required' }, { status: 400 });
    }

    const posting = await prisma.internalJobPosting.create({
      data: {
        company: { connect: { id: companyId } },
        title: title.trim(),
        departmentId: departmentId || null,
        description: description.trim(),
        requirements: requirements ? JSON.stringify(requirements) : null,
        salaryRange: salaryRange ? JSON.stringify(salaryRange) : null,
        location: location || null,
        employmentType,
        status: 'DRAFT',
        closingDate: closingDate ? new Date(closingDate) : null,
        createdById,
      },
    });
    return NextResponse.json({ data: posting }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process job posting request' }, { status: 500 });
  }
}
