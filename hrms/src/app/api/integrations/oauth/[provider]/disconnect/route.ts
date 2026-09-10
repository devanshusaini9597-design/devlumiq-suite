import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { requireAuth } from '@/lib/server-auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const auth = await requireAuth(request, [
    'HR_ADMIN',
    'SUPER_ADMIN',
    'ADMIN',
    'OWNER',
    'PAYROLL_ADMIN',
  ]);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { provider } = await params;
  await prisma.integrationConfig.updateMany({
    where: { companyId: auth.companyId, provider },
    data: {
      enabled: false,
      accessToken: null,
      refreshToken: null,
      webhookUrl: null,
      externalId: null,
      metadata: Prisma.JsonNull,
    },
  });

  return NextResponse.json({ ok: true, provider });
}
