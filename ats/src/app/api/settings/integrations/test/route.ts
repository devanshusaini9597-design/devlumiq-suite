import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { testCheckrConnection } from '@/lib/checkr-client';
import { resolveOpenAIKey, resolveOrgCredential, revealSecret } from '@/lib/org-credentials';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/settings/integrations/test
 * Body: { provider: string }
 * Enterprise-style connection test after BYOK save.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['ADMIN', 'SUPER_ADMIN', 'OWNER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const provider = String(body.provider || '').toLowerCase();
  const orgId = session.organizationId;

  try {
    switch (provider) {
      case 'checkr': {
        const result = await testCheckrConnection(orgId);
        return NextResponse.json(result, { status: result.ok ? 200 : 400 });
      }
      case 'openai': {
        const key = await resolveOpenAIKey(orgId);
        if (!key) {
          return NextResponse.json({ ok: false, error: 'No OpenAI key configured' }, { status: 400 });
        }
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${key}` },
        });
        if (!res.ok) {
          return NextResponse.json(
            { ok: false, error: `OpenAI rejected key (HTTP ${res.status})` },
            { status: 400 },
          );
        }
        return NextResponse.json({ ok: true, accountName: 'OpenAI API' });
      }
      case 'slack': {
        const row = await prisma.integrationConfig.findUnique({
          where: { organizationId_provider: { organizationId: orgId, provider: 'slack' } },
        });
        const token = revealSecret(row?.accessToken);
        if (!token || !row?.enabled) {
          return NextResponse.json({ ok: false, error: 'Slack not connected' }, { status: 400 });
        }
        const res = await fetch('https://slack.com/api/auth.test', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { ok?: boolean; error?: string; team?: string };
        if (!data.ok) {
          return NextResponse.json({ ok: false, error: data.error || 'Slack auth.test failed' }, { status: 400 });
        }
        return NextResponse.json({ ok: true, accountName: data.team || 'Slack' });
      }
      case 'razorpayx': {
        const row = await prisma.integrationConfig.findUnique({
          where: { organizationId_provider: { organizationId: orgId, provider: 'razorpayx' } },
        });
        const keyId = revealSecret(row?.accessToken);
        const meta = (row?.metadata || {}) as { keySecret?: string; accountNumber?: string };
        const keySecret = revealSecret(meta.keySecret) || meta.keySecret;
        if (!keyId || !keySecret) {
          return NextResponse.json(
            { ok: false, error: 'RazorpayX keyId + keySecret required' },
            { status: 400 },
          );
        }
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const res = await fetch('https://api.razorpay.com/v1/payments?count=1', {
          headers: { Authorization: `Basic ${auth}` },
        });
        if (!res.ok) {
          return NextResponse.json(
            { ok: false, error: `Razorpay auth failed (HTTP ${res.status})` },
            { status: 400 },
          );
        }
        return NextResponse.json({ ok: true, accountName: 'RazorpayX' });
      }
      case 'whatsapp': {
        const cred = await resolveOrgCredential(orgId, 'whatsapp');
        if (!cred) {
          return NextResponse.json({ ok: false, error: 'WhatsApp not configured' }, { status: 400 });
        }
        const phoneId = (cred.metadata.phoneNumberId as string) || process.env.WHATSAPP_PHONE_NUMBER_ID;
        if (!phoneId) {
          return NextResponse.json({ ok: false, error: 'Missing phoneNumberId in metadata' }, { status: 400 });
        }
        const res = await fetch(`https://graph.facebook.com/v19.0/${phoneId}`, {
          headers: { Authorization: `Bearer ${cred.secret}` },
        });
        if (!res.ok) {
          return NextResponse.json(
            { ok: false, error: `WhatsApp Graph rejected token (HTTP ${res.status})` },
            { status: 400 },
          );
        }
        return NextResponse.json({ ok: true, accountName: 'WhatsApp Business' });
      }
      default:
        return NextResponse.json(
          {
            ok: false,
            error: `Connection test not implemented for "${provider}". Supported: checkr, openai, slack, razorpayx, whatsapp.`,
          },
          { status: 400 },
        );
    }
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'Connection test failed' },
      { status: 500 },
    );
  }
}
