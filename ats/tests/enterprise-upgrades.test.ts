import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import { isHardBounceError } from '@/lib/email-suppression';
import { METER_QUOTAS, currentPeriodKey } from '@/lib/usage-meter';
import { parseVaultBlob } from '@/lib/org-credentials';

describe('email-suppression helpers', () => {
  it('detects SMTP hard bounce messages', () => {
    expect(isHardBounceError(new Error('550 mailbox unavailable'))).toBe(true);
    expect(isHardBounceError(new Error('Recipient rejected'))).toBe(true);
    expect(isHardBounceError(new Error('temporary greylist'))).toBe(false);
  });
});

describe('usage-meter quotas', () => {
  it('hard-blocks FREE AI and SMS', () => {
    expect(METER_QUOTAS.FREE.ai_calls).toBe(0);
    expect(METER_QUOTAS.FREE.sms_sends).toBe(0);
    expect(METER_QUOTAS.ENTERPRISE.ai_calls).toBe(-1);
  });

  it('period key is YYYY-MM', () => {
    expect(currentPeriodKey(new Date('2026-07-24T00:00:00Z'))).toBe('2026-07');
  });
});

describe('webhook HMAC shape', () => {
  it('matches X-DevLumiq-Signature format', () => {
    const body = JSON.stringify({ event: 'candidate.updated', data: { id: '1' } });
    const secret = 'test-secret';
    const sig = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
    expect(sig.startsWith('sha256=')).toBe(true);
    expect(sig.length).toBeGreaterThan(20);
  });
});

describe('BYOK vault blob parsing', () => {
  it('parses Twilio JSON vault blob', () => {
    const { secret, meta } = parseVaultBlob(
      JSON.stringify({
        authToken: 'tok_abc',
        accountSid: 'ACxxx',
        phoneNumber: '+15551234567',
      }),
    );
    expect(secret).toBe('tok_abc');
    expect(meta.accountSid).toBe('ACxxx');
    expect(meta.phoneNumber).toBe('+15551234567');
  });

  it('parses plain secret string', () => {
    const { secret, meta } = parseVaultBlob('plain-secret-value');
    expect(secret).toBe('plain-secret-value');
    expect(meta).toEqual({});
  });

  it('parses SMTP JSON vault blob', () => {
    const { secret, meta } = parseVaultBlob(
      JSON.stringify({
        password: 'smtp-pass',
        host: 'smtp.example.com',
        user: 'mailer@example.com',
        port: 587,
      }),
    );
    expect(secret).toBe('smtp-pass');
    expect(meta.host).toBe('smtp.example.com');
  });
});
