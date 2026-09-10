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
  it('parses dotted quad', () => {
    expect(parseIpv4Host('127.0.0.1')).toEqual([127, 0, 0, 1]);
    expect(parseIpv4Host('169.254.169.254')).toEqual([169, 254, 169, 254]);
  });

  it('parses decimal and hex 32-bit forms', () => {
    expect(parseIpv4Host('2130706433')).toEqual([127, 0, 0, 1]);
    expect(parseIpv4Host('0x7f000001')).toEqual([127, 0, 0, 1]);
  });

  it('parses short and octal forms', () => {
    expect(parseIpv4Host('127.1')).toEqual([127, 0, 0, 1]);
    expect(parseIpv4Host('0177.0.0.1')).toEqual([127, 0, 0, 1]);
  });

  it('returns null for hostnames', () => {
    expect(parseIpv4Host('example.com')).toBeNull();
  });
});

describe('isSafeOutboundUrl', () => {
  it('allows public https URLs', () => {
    expect(isSafeOutboundUrl('https://example.com/hook')).toBe(true);
  });

  it('blocks loopback, metadata, and private ranges', () => {
    expect(isSafeOutboundUrl('http://127.0.0.1/')).toBe(false);
    expect(isSafeOutboundUrl('http://localhost/admin')).toBe(false);
    expect(isSafeOutboundUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isSafeOutboundUrl('http://10.0.0.5/')).toBe(false);
    expect(isSafeOutboundUrl('http://192.168.1.1/')).toBe(false);
    expect(isSafeOutboundUrl('http://172.16.0.1/')).toBe(false);
  });

  it('blocks alternate IP encodings of loopback', () => {
    expect(isSafeOutboundUrl('http://2130706433/')).toBe(false);
    expect(isSafeOutboundUrl('http://127.1/')).toBe(false);
    expect(isSafeOutboundUrl('http://0177.0.0.1/')).toBe(false);
    expect(isSafeOutboundUrl('http://0x7f000001/')).toBe(false);
  });

  it('blocks non-http schemes and userinfo', () => {
    expect(isSafeOutboundUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeOutboundUrl('https://user:pass@example.com/')).toBe(false);
  });
});

describe('fetchSafeOutbound', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not follow POST redirects (SSRF via Location)', async () => {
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
      fetchSafeOutbound('https://example.com/hook', {
        method: 'POST',
        body: '{}',
      }),
    ).rejects.toThrow(/redirects are not followed/i);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
