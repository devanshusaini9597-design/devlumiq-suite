import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforceModuleForRequest } from '@/lib/module-guard';

export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || '';
    const employeeId = searchParams.get('employeeId') || '';
    const activeOnly = searchParams.get('activeOnly') !== 'false';

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const [templates, signatureRequests] = await Promise.all([
      prisma.documentTemplate.findMany({
        where: {
          ...(activeOnly && { isActive: true }),
          ...(type && { type }),
          companyId,
        },
        include: { _count: { select: { signatureRequests: true } } },
        orderBy: { name: 'asc' },
      }),
      employeeId
        ? prisma.documentSignatureRequest.findMany({
            where: { employeeId, template: { companyId } },
            include: { template: { select: { id: true, name: true, type: true } } },
            orderBy: { sentAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({ data: templates, signatureRequests });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch document templates' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const { searchParams } = new URL(request.url);
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { action } = body;

    if (action === 'send') {
      const { templateId, employeeId, title, renderedContent, expiresAt } = body;
      if (!templateId || !employeeId || !title) {
        return NextResponse.json({ error: 'templateId, employeeId, title required' }, { status: 400 });
      }
      // Verify template belongs to company
      const tpl = await prisma.documentTemplate.findFirst({
        where: { id: templateId, companyId },
      });
      if (!tpl) {
        return NextResponse.json({ error: 'Template not found in this company' }, { status: 404 });
      }
      const req = await prisma.documentSignatureRequest.create({
        data: {
          template: { connect: { id: templateId } },
          employee: { connect: { id: employeeId } },
          company: { connect: { id: companyId } },
          title: title.trim(),
          renderedContent: renderedContent || null,
          status: 'PENDING',
          expiresAt: expiresAt ? new Date(expiresAt) : null,
        },
        include: { template: { select: { id: true, name: true, type: true } } },
      });
      return NextResponse.json({ data: req }, { status: 201 });
    }

    if (action === 'sign') {
      const { requestId } = body;
      const req = await prisma.documentSignatureRequest.update({
        where: { id: requestId },
        data: { status: 'SIGNED', signedAt: new Date() },
      });
      return NextResponse.json({ data: req });
    }

    const { name, type, description, content, variables, createdById } = body;
    if (!name?.trim() || !type || !content?.trim() || !createdById) {
      return NextResponse.json({ error: 'name, type, content, createdById required' }, { status: 400 });
    }

    const template = await prisma.documentTemplate.create({
      data: {
        name: name.trim(),
        type,
        description: description?.trim() || null,
        content: content.trim(),
        variables: variables ? JSON.stringify(variables) : null,
        createdById,
        companyId,
      },
    });
    return NextResponse.json({ data: template }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process document template request' }, { status: 500 });
  }
}
