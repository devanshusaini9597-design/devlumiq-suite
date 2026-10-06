import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforceModuleForRequest } from '@/lib/module-guard';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { entityType } = body;

    if (entityType === 'application') {
      const app = await prisma.internalApplication.update({
        where: { id, employee: { companyId } },
        data: { ...(body.status !== undefined && { status: body.status }) },
      });
      return NextResponse.json({ data: app });
    }

    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.status !== undefined) {
      data.status = body.status;
      if (body.status === 'ACTIVE') data.postedAt = new Date();
    }
    if (body.closingDate !== undefined) data.closingDate = body.closingDate ? new Date(body.closingDate) : null;
    if (body.location !== undefined) data.location = body.location;
    if (body.employmentType !== undefined) data.employmentType = body.employmentType;
    if (body.requirements !== undefined) data.requirements = JSON.stringify(body.requirements);
    if (body.salaryRange !== undefined) data.salaryRange = JSON.stringify(body.salaryRange);

    const posting = await prisma.internalJobPosting.update({ where: { id, companyId }, data });
    return NextResponse.json({ data: posting });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update job posting' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
    if (!auth) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    const { companyId } = auth;

    await prisma.internalJobPosting.delete({ where: { id, companyId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete job posting' }, { status: 500 });
  }
}
