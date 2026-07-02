import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? '';
    const activeOnly = searchParams.get('active') === 'true';

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const structures = await prisma.salaryStructure.findMany({
      where: {
        ...(search ? { name: { contains: search } } : {}),
        ...(activeOnly ? { active: true } : {}),
        companyId,
      },
      include: { _count: { select: { employees: true } } },
      orderBy: { createdAt: 'asc' },
    });

    const data = structures.map((s) => ({
      ...s,
      components: (() => { try { return JSON.parse(s.components); } catch { return []; } })(),
      assignedCount: s._count.employees,
      _count: undefined,
    }));

    return NextResponse.json({ data, total: data.length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN']);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized or insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { name, code, description, components, effectiveFrom, effectiveTill, active } = body;
    if (!name || !code || !components || !effectiveFrom) {
      return NextResponse.json({ error: 'name, code, components, effectiveFrom are required' }, { status: 400 });
    }

    const existing = await prisma.salaryStructure.findFirst({
      where: {
        code,
        companyId,
      },
    });
    if (existing) {
      return NextResponse.json({ error: `Code "${code}" already exists` }, { status: 409 });
    }

    const created = await prisma.salaryStructure.create({
      data: {
        name, code, description: description ?? null,
        components: JSON.stringify(components),
        effectiveFrom: new Date(effectiveFrom),
        effectiveTill: effectiveTill ? new Date(effectiveTill) : null,
        active: active ?? true,
        companyId,
      },
    });

    return NextResponse.json({
      data: { ...created, components: JSON.parse(created.components), assignedCount: 0 },
    }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
