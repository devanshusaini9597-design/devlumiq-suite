import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

/** Admin toggle: require MFA for all users in the organization. */
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { mfaRequired } = await request.json();
  const company = await prisma.company.update({
    where: { id: session.organizationId },
    data: { mfaRequired: Boolean(mfaRequired) },
    select: { id: true, mfaRequired: true },
  });

  return NextResponse.json({ organizationId: company.id, mfaRequired: company.mfaRequired });
}

export async function GET() {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const company = await prisma.company.findUnique({
    where: { id: session.organizationId },
    select: { mfaRequired: true },
  });
  return NextResponse.json({ mfaRequired: company?.mfaRequired ?? false });
}
