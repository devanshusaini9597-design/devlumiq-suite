import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OAUTH_PROVIDERS, type OrgOAuthProvider } from '@/lib/integrations/oauth-providers';

/** Roles that can connect integrations may also disconnect them */
const MANAGE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'OWNER', 'RECRUITER', 'HIRING_MANAGER'];

/** POST /api/integrations/oauth/:provider/disconnect — clear org tokens + vault mirror */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!MANAGE_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { provider: raw } = await params;
  const provider = String(raw || '').toLowerCase();
  if (!provider) {
    return NextResponse.json({ error: 'Provider required' }, { status: 400 });
  }

  await prisma.integrationConfig.updateMany({
    where: { organizationId: session.organizationId, provider },
    data: {
      enabled: false,
      accessToken: null,
      refreshToken: null,
      webhookUrl: null,
    },
  });

  // Clear mirrored BYOK vault row when present
  try {
    await prisma.orgApiKeyConfig.deleteMany({
      where: { organizationId: session.organizationId, provider },
    });
  } catch {
    /* vault table may be missing on older DBs */
  }

  return NextResponse.json({
    ok: true,
    provider,
    name: OAUTH_PROVIDERS[provider as OrgOAuthProvider]?.name || provider,
  });
}
