import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const auth = await requireAuth(request, ['HR_ADMIN', 'SUPER_ADMIN', 'ADMIN', 'PAYROLL_ADMIN']);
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
    },
  });

  return NextResponse.json({ ok: true, provider });
}
