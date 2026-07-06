import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function authorized(request: NextRequest): boolean {
  const secret = process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET;
  if (!secret) return false;
  return request.headers.get('x-platform-service-secret') === secret;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!authorized(request)) {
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
