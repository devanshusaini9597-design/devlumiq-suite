import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('dns', () => ({
  promises: {
    lookup: vi.fn(async () => [{ address: '93.184.216.34', family: 4 }]),
  },
}));

import {
  isSafeOutboundUrl,
  parseIpv4Host,
  fetchSafeOutbound,
} from '@/lib/safe-outbound-url';

describe('parseIpv4Host', () => {
  it('parses decimal and short loopback encodings', () => {
    expect(parseIpv4Host('2130706433')).toEqual([127, 0, 0, 1]);
    expect(parseIpv4Host('127.1')).toEqual([127, 0, 0, 1]);
    expect(parseIpv4Host('0177.0.0.1')).toEqual([127, 0, 0, 1]);
  });
});

describe('isSafeOutboundUrl', () => {
  it('blocks loopback encodings and metadata', () => {
    expect(isSafeOutboundUrl('https://example.com/hook')).toBe(true);
    expect(isSafeOutboundUrl('http://2130706433/')).toBe(false);
    expect(isSafeOutboundUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
  });
});

describe('fetchSafeOutbound', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not follow POST redirects', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(null, {
          status: 302,
          headers: { Location: 'http://169.254.169.254/latest/meta-data/' },
        });
      }),
    );

    await expect(
      fetchSafeOutbound('https://example.com/hook', { method: 'POST', body: '{}' }),
    ).rejects.toThrow(/redirects are not followed/i);
  });
});
