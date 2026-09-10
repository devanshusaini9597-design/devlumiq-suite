import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/with-permission';
import { sendWhatsAppTemplate } from '@/lib/integrations/whatsapp';
import { resolveWhatsAppCreds } from '@/lib/org-credentials';
import { assertModuleEnabled } from '@/lib/tenant-modules';

/**
 * POST /api/whatsapp/send
 *
 * Prefers per-tenant IntegrationConfig / vault (BYOK).
 * Falls back to WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID env vars.
 */
export const POST = withPermission('USE_EMAIL_TEMPLATES', async (request: NextRequest, _ctx, session) => {
  if (session.organizationId) {
    const moduleGate = await assertModuleEnabled(session.organizationId, 'WHATSAPP');
    if (moduleGate) return moduleGate;
  }
  const { phone, message, candidateId, templateName, languageCode, bodyParams } = await request.json();

  if (!phone || (!message && !templateName)) {
    return NextResponse.json(
      { error: 'phone and message (or templateName) are required' },
      { status: 400 },
    );
  }

  const to = String(phone).replace(/[\s\-()]/g, '');
  const organizationId = session.organizationId;

  if (organizationId && templateName) {
    const result = await sendWhatsAppTemplate(
      organizationId,
      to,
      String(templateName),
      languageCode ? String(languageCode) : 'en',
      Array.isArray(bodyParams) ? bodyParams.map(String) : [],
    );
    if (!result.sent) {
      return NextResponse.json(
        { error: result.error || 'WhatsApp template delivery failed' },
        { status: 502 },
      );
    }
    return NextResponse.json({
      ok: true,
      candidateId,
      messageId: result.messageId,
      mode: 'tenant-template',
    });
  }

  const creds = organizationId
    ? await resolveWhatsAppCreds(organizationId)
    : null;
  const token = creds?.token || process.env.WHATSAPP_TOKEN;
  const phoneNumberId = creds?.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId || !message) {
    return NextResponse.json(
      {
        error:
          'WhatsApp is not configured. Connect WhatsApp in Settings → Integrations, or set WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID.',
      },
      { status: 503 },
    );
  }

  const res = await fetch(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: String(message) },
      }),
    },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error('WhatsApp API error', err);
    return NextResponse.json(
      { error: 'WhatsApp delivery failed', detail: err },
      { status: res.status },
    );
  }

  return NextResponse.json({
    ok: true,
    candidateId,
    mode: creds ? 'tenant-text' : 'env',
  });
});
