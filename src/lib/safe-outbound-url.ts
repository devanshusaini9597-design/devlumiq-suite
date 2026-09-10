/**
 * Outbound URL safety for platform server-side fetches (SSO IdP metadata, etc.).
 * Blocks SSRF to private networks; allows localhost only when NODE_ENV=development.
 */

import { promises as dns } from 'dns';

const BLOCKED_HOSTS = new Set([
  'localhost',
  'localhost.',
  'metadata.google.internal',
  'metadata.google.internal.',
  'metadata',
  '0.0.0.0',
  '::',
  '::1',
  '[::1]',
]);

function allowLocalDev(): boolean {
  return process.env.NODE_ENV === 'development';
}

function isLocalHostname(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '');
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '[::1]' ||
    h.endsWith('.localhost')
  );
}

function ipv4ToOctets(a: number, b: number, c: number, d: number): number[] | null {
  if ([a, b, c, d].some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return [a, b, c, d];
}

function parseNumericPart(p: string): number | null {
  const s = p.toLowerCase();
  if (s.startsWith('0x')) {
    if (!/^0x[0-9a-f]+$/.test(s)) return null;
    const n = parseInt(s, 16);
    return Number.isFinite(n) ? n : null;
  }
  if (s.length > 1 && s.startsWith('0') && /^[0-7]+$/.test(s)) {
    const n = parseInt(s, 8);
    return Number.isFinite(n) ? n : null;
  }
  if (!/^\d+$/.test(s)) return null;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : null;
}

export function parseIpv4Host(host: string): number[] | null {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (!h || h.includes(':')) return null;

  if (!h.includes('.')) {
    const n = parseNumericPart(h);
    if (n === null || n < 0 || n > 0xffffffff) return null;
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  }

  const parts = h.split('.');
  if (parts.length === 0 || parts.length > 4) return null;
  const nums = parts.map(parseNumericPart);
  if (nums.some((n) => n === null)) return null;
  const values = nums as number[];

  if (parts.length === 4) return ipv4ToOctets(values[0], values[1], values[2], values[3]);
  if (parts.length === 3) return ipv4ToOctets(values[0], values[1], (values[2] >>> 8) & 255, values[2] & 255);
  if (parts.length === 2) {
    const rest = values[1];
    return ipv4ToOctets(values[0], (rest >>> 16) & 255, (rest >>> 8) & 255, rest & 255);
  }
  return null;
}

export function isPrivateOrReservedIpv4(octets: number[]): boolean {
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIpv6(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (!h.includes(':')) return false;
  if (h === '::1' || h === '::' || h === '0:0:0:0:0:0:0:1') return true;
  if (h.startsWith('fe80') || h.startsWith('fc') || h.startsWith('fd')) return true;
  if (h.startsWith('::ffff:')) {
    const mapped = h.slice('::ffff:'.length);
    const v4 = parseIpv4Host(mapped);
    if (v4 && isPrivateOrReservedIpv4(v4)) return true;
  }
  return false;
}

/** Absolute https URL; localhost/http only allowed in development. */
export function isSafeOutboundUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return false;
  }
  if (u.username || u.password) return false;

  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return false;

  const localOk = allowLocalDev() && isLocalHostname(host);
  if (u.protocol === 'https:') {
    // ok
  } else if (u.protocol === 'http:' && localOk) {
    // ok in development
  } else {
    return false;
  }

  if (BLOCKED_HOSTS.has(host) || BLOCKED_HOSTS.has(`${host}.`)) {
    if (!localOk) return false;
  } else if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    if (!localOk) return false;
  }

  const v4 = parseIpv4Host(host);
  if (v4 && isPrivateOrReservedIpv4(v4) && !localOk) return false;
  if (isBlockedIpv6(host) && !localOk) return false;

  return true;
}

async function resolveAndCheckHost(hostname: string): Promise<boolean> {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const localOk = allowLocalDev() && isLocalHostname(host);
  if (localOk) return true;

  const asIp = parseIpv4Host(host);
  if (asIp) return !isPrivateOrReservedIpv4(asIp);
  if (isBlockedIpv6(host)) return false;

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records.length) return false;
    for (const rec of records) {
      const addr = rec.address;
      const v4 = parseIpv4Host(addr);
      if (v4 && isPrivateOrReservedIpv4(v4)) return false;
      if (isBlockedIpv6(addr)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function assertSafeOutboundUrl(
  raw: string,
): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  try {
    if (!isSafeOutboundUrl(raw)) {
      return { ok: false, error: 'private, metadata, or non-https URL blocked' };
    }
    const url = new URL(raw.trim());
    const dnsOk = await resolveAndCheckHost(url.hostname);
    if (!dnsOk) {
      return { ok: false, error: 'URL resolves to a private or reserved address' };
    }
    return { ok: true, url };
  } catch {
    return { ok: false, error: 'invalid URL' };
  }
}
