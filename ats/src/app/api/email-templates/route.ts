import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth, withPermission } from '@/lib/with-permission';

export const GET = withAuth(async (_req, _ctx, session) => {
  try {
    const templates = await prisma.emailTemplate.findMany({
      where: {
        OR: [
          { isSystem: true },
          { organizationId: session.organizationId ?? undefined },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ templates });
  } catch {
    return NextResponse.json({ templates: [] }, { status: 500 });
  }
});

export const POST = withPermission('USE_EMAIL_TEMPLATES', async (req: NextRequest, _ctx, session) => {
  try {
    const data = await req.json();
    const template = await prisma.emailTemplate.create({
      data: {
        name: data.name,
        subject: data.subject,
        body: data.body,
        category: data.category || 'general',
        variables: data.variables || '{{candidateName}},{{position}},{{companyName}}',
        isDefault: data.isDefault || false,
        organizationId: session.organizationId ?? undefined,
      },
    });
    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
});
