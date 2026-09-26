import { describe, it, expect, afterEach } from 'vitest';
import { createHmac } from 'crypto';
import {
  productHeaderToken,
  webhookSignatureHeader,
  webhookDeliveryHeaders,
  WEBHOOK_SIGNATURE_ALIAS,
} from '@/lib/webhook-outbound';

describe('webhook outbound headers', () => {
  const prevHeader = process.env.WEBHOOK_SIGNATURE_HEADER;
  const prevName = process.env.NEXT_PUBLIC_PRODUCT_NAME;

  afterEach(() => {
    if (prevHeader === undefined) delete process.env.WEBHOOK_SIGNATURE_HEADER;
    else process.env.WEBHOOK_SIGNATURE_HEADER = prevHeader;
    if (prevName === undefined) delete process.env.NEXT_PUBLIC_PRODUCT_NAME;
    else process.env.NEXT_PUBLIC_PRODUCT_NAME = prevName;
  });

  it('turns product name into a header token', () => {
    expect(productHeaderToken('Workflow')).toBe('Workflow');
    expect(productHeaderToken('Workflow.mk')).toBe('Workflow-mk');
    expect(productHeaderToken('DevLumiq Suite')).toBe('DevLumiq-Suite');
  });

  it('uses WEBHOOK_SIGNATURE_HEADER when valid', () => {
    process.env.WEBHOOK_SIGNATURE_HEADER = 'X-Workflow-Signature';
    expect(webhookSignatureHeader()).toBe('X-Workflow-Signature');
  });

  it('sends branded header plus X-Webhook-Signature', () => {
    process.env.WEBHOOK_SIGNATURE_HEADER = 'X-Acme-Signature';
    const body = JSON.stringify({ event: 'candidate.updated' });
    const secret = 'test-secret';
    const headers = webhookDeliveryHeaders(secret, body);
    const expected = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
    expect(headers['X-Acme-Signature']).toBe(expected);
    expect(headers[WEBHOOK_SIGNATURE_ALIAS]).toBe(expected);
    expect(headers['X-DevLumiq-Signature']).toBeUndefined();
  });
});
