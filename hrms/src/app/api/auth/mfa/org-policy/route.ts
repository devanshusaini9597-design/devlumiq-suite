import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveAuthUser } from '@/lib/server-auth';

/** Admin toggle: require MFA for all users in the company. */
export async function PUT(request: NextRequest) {
  const auth = await resolveAuthUser(request);
  if (!auth?.companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['HR_ADMIN', 'SUPER_ADMIN', 'OWNER', 'ADMIN'].includes(auth.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { mfaRequired } = await request.json();
  const company = await prisma.company.update({
    where: { id: auth.companyId },
    data: { mfaRequired: Boolean(mfaRequired) },
    select: { id: true, mfaRequired: true },
  });

  return NextResponse.json({ companyId: company.id, mfaRequired: company.mfaRequired });
}

export async function GET(request: NextRequest) {
  const auth = await resolveAuthUser(request);
  if (!auth?.companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const company = await prisma.company.findUnique({
    where: { id: auth.companyId },
    select: { mfaRequired: true },
  });
  return NextResponse.json({ mfaRequired: company?.mfaRequired ?? false });
}
