/**
 * White-label outbound webhook headers.
 * HMAC value is always `sha256=<hex>` of the raw JSON body.
 * Header *name* follows the deployed product name (or WEBHOOK_SIGNATURE_HEADER).
 */
import { createHmac } from 'crypto';
import { PRODUCT_NAME } from '@/lib/product';

export const WEBHOOK_SIGNATURE_ALIAS = 'X-Webhook-Signature';

export function productHeaderToken(name: string): string {
  const token = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return token || 'App';
}

export function webhookSignatureHeader(): string {
  const override = process.env.WEBHOOK_SIGNATURE_HEADER?.trim();
  if (override && /^X-[A-Za-z0-9][A-Za-z0-9-]*$/i.test(override)) {
    return override;
  }
  return `X-${productHeaderToken(PRODUCT_NAME)}-Signature`;
}

export function webhookUserAgent(): string {
  const override = process.env.WEBHOOK_USER_AGENT?.trim();
  if (override) return override.slice(0, 80);
  return `${productHeaderToken(PRODUCT_NAME)}-ATS-Webhooks/1.0`;
}

export function signWebhookBody(secret: string, body: string): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

/** Headers sent on each outbound webhook POST. */
export function webhookDeliveryHeaders(secret: string, body: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': webhookUserAgent(),
  };
  if (!secret) return headers;

  const sig = signWebhookBody(secret, body);
  const primary = webhookSignatureHeader();
  headers[primary] = sig;
  if (primary.toLowerCase() !== WEBHOOK_SIGNATURE_ALIAS.toLowerCase()) {
    headers[WEBHOOK_SIGNATURE_ALIAS] = sig;
  }
  headers['X-Webhook-Secret'] = secret;
  return headers;
}

export function webhookSigningMeta() {
  return {
    signatureHeader: webhookSignatureHeader(),
    signatureAlias: WEBHOOK_SIGNATURE_ALIAS,
    userAgent: webhookUserAgent(),
  };
}
