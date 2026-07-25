/**
 * WhatsApp Business Cloud API notifications (Meta).
 * Resolves credentials: OrgApiKeyConfig vault → IntegrationConfig → env.
 */
import { resolveWhatsAppCreds } from '@/lib/org-credentials';

export async function sendWhatsAppTemplate(
  organizationId: string,
  toE164: string,
  templateName: string,
  languageCode = 'en',
  bodyParams: string[] = [],
): Promise<{ sent: boolean; error?: string; messageId?: string }> {
  const creds = await resolveWhatsAppCreds(organizationId);
  if (!creds) {
    return { sent: false, error: 'WhatsApp not configured for this organization' };
  }

  const res = await fetch(
    `https://graph.facebook.com/v19.0/${creds.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toE164.replace(/\D/g, ''),
        type: 'template',
        template: {
          name: templateName,
          language: { code: languageCode },
          components: bodyParams.length
            ? [
                {
                  type: 'body',
                  parameters: bodyParams.map((t) => ({ type: 'text', text: t })),
                },
              ]
            : undefined,
        },
      }),
    },
  );
  if (!res.ok) {
    return { sent: false, error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  const data = (await res.json()) as { messages?: Array<{ id?: string }> };
  return { sent: true, messageId: data.messages?.[0]?.id };
}
