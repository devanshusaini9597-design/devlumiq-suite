import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId, role } = auth;

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId') || '';
    const status = searchParams.get('status') || '';
    const category = searchParams.get('category') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const skip = (page - 1) * limit;

    const isAdmin = ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN'].includes(role);
    const isManager = role === 'MANAGER';

    const where: Record<string, unknown> = {};
    if (!isAdmin) {
      if (isManager && !employeeId) {
        // manager sees team + own - scoped at API by passing employeeId
      } else {
        where.employee = { id: employeeId || undefined, companyId };
      }
    }
    if (employeeId) where.employee = { id: employeeId, companyId };
    if (status) where.status = status;
    if (category) where.category = category;
    if (!employeeId) where.employee = { ...(where.employee as object || {}), companyId };

    const [items, total] = await Promise.all([
      prisma.expenseClaim.findMany({
        where,
        include: { employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true, department: { select: { name: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.expenseClaim.count({ where }),
    ]);

    const stats = {
      total: await prisma.expenseClaim.count({ where: { ...(where) } }),
      draft: await prisma.expenseClaim.count({ where: { ...where, status: 'DRAFT' } }),
      submitted: await prisma.expenseClaim.count({ where: { ...where, status: 'SUBMITTED' } }),
      approved: await prisma.expenseClaim.count({ where: { ...where, status: 'APPROVED' } }),
      rejected: await prisma.expenseClaim.count({ where: { ...where, status: 'REJECTED' } }),
      paid: await prisma.expenseClaim.count({ where: { ...where, status: 'PAID' } }),
    };

    return NextResponse.json({ data: items, total, page, limit, stats });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 });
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
    const { employeeId, title, description, category, amount, currency, receiptUrl, expenseDate, notes } = body;

    if (!employeeId || !title?.trim() || !category || !amount || !expenseDate) {
      return NextResponse.json({ error: 'employeeId, title, category, amount, expenseDate are required' }, { status: 400 });
    }

    if (companyId) {
      const emp = await prisma.employee.findFirst({
        where: { id: employeeId, companyId },
      });
      if (!emp) {
        return NextResponse.json({ error: 'Employee not found in this company' }, { status: 404 });
      }
    }

    let resolvedCurrency: string = currency || '';
    if (!resolvedCurrency) {
      const settings = await prisma.companySettings.findUnique({
        where: { companyId },
        select: { currency: true },
      });
      resolvedCurrency = settings?.currency || 'INR';
    }

    const claim = await prisma.expenseClaim.create({
      data: {
        employee: { connect: { id: employeeId } },
        company: { connect: { id: companyId } },
        title: title.trim(),
        description: description?.trim() || null,
        category,
        amount: parseFloat(amount),
        currency: resolvedCurrency,
        receiptUrl: receiptUrl || null,
        expenseDate: new Date(expenseDate),
        notes: notes?.trim() || null,
        status: 'DRAFT',
      },
      include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    });

    return NextResponse.json({ data: claim }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create expense claim' }, { status: 500 });
  }
}
