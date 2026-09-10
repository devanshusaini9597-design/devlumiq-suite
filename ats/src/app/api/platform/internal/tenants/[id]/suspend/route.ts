import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isPlatformServiceRequest } from '@/lib/platform-internal';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isPlatformServiceRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const { suspend } = await request.json();

  const company = await prisma.company.update({
    where: { id },
    data: {
      isSuspended: !!suspend,
      suspendedAt: suspend ? new Date() : null,
    },
  });

  return NextResponse.json({ ok: true, name: company.name, isSuspended: company.isSuspended });
}
