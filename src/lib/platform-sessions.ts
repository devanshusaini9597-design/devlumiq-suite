import { createHash } from 'crypto';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/blog-db';
import { getClientIp } from '@/lib/rate-limit';
import { SESSION_MAX_AGE } from '@/lib/platform-auth';

export function hashSessionId(id: string): string {
  return createHash('sha256').update(id).digest('hex').slice(0, 32);
}

export async function createPlatformUserSession(opts: {
  userId: string;
  request?: Request | NextRequest | null;
}) {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);
  const ipAddress = opts.request ? getClientIp(opts.request) : null;
  const userAgent = opts.request?.headers.get('user-agent')?.slice(0, 400) || null;

  try {
    return await prisma.platformUserSession.create({
      data: {
        userId: opts.userId,
        ipAddress: ipAddress === 'unknown' ? null : ipAddress,
        userAgent,
        expiresAt,
      },
    });
  } catch (err) {
    console.warn('[platform-sessions] create failed (schema may need push):', err);
    return null;
  }
}

export async function touchPlatformUserSession(sessionId: string | null | undefined) {
  if (!sessionId) return;
  try {
    await prisma.platformUserSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { lastSeenAt: new Date() },
    });
  } catch {
    /* ignore */
  }
}

export async function listPlatformUserSessions(userId: string) {
  try {
    const rows = await prisma.platformUserSession.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastSeenAt: 'desc' },
      take: 50,
    });
    return rows;
  } catch {
    return [];
  }
}

export async function revokePlatformUserSession(userId: string, sessionId: string) {
  try {
    const res = await prisma.platformUserSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return res.count > 0;
  } catch {
    return false;
  }
}

export async function revokeOtherPlatformSessions(userId: string, keepSessionId?: string | null) {
  try {
    const res = await prisma.platformUserSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(keepSessionId ? { id: { not: keepSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
    return res.count;
  } catch {
    return 0;
  }
}

export async function revokeAllPlatformSessions(userId: string) {
  return revokeOtherPlatformSessions(userId, null);
}

/** Parse IPv4/IPv6 or simple CIDR (/8-/32 for IPv4). */
export function normalizeCidr(input: string): string | null {
  const raw = input.trim();
  if (!raw || raw.length > 64) return null;
  if (raw.includes('/')) {
    const [ip, bitsStr] = raw.split('/');
    const bits = Number(bitsStr);
    if (!ip || !Number.isInteger(bits)) return null;
    if (ip.includes(':')) {
      if (bits < 0 || bits > 128) return null;
      return `${ip.toLowerCase()}/${bits}`;
    }
    if (!isIpv4(ip) || bits < 0 || bits > 32) return null;
    return `${ip}/${bits}`;
  }
  if (raw.includes(':')) return raw.toLowerCase();
  if (!isIpv4(raw)) return null;
  return raw;
}

function isIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    const n = Number(p);
    return Number.isInteger(n) && n >= 0 && n <= 255 && String(n) === p;
  });
}

function ipv4ToInt(ip: string): number {
  return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

export function ipMatchesCidr(ip: string, cidr: string): boolean {
  if (!ip || ip === 'unknown') return false;
  if (ip === cidr) return true;
  if (!cidr.includes('/')) return ip.toLowerCase() === cidr.toLowerCase();

  const [base, bitsStr] = cidr.split('/');
  const bits = Number(bitsStr);
  if (!isIpv4(ip) || !isIpv4(base) || !Number.isInteger(bits)) {
    // Basic IPv6 equality only for non-CIDR / exact match already handled
    return ip.toLowerCase() === base.toLowerCase();
  }
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

export async function listIpAllowlist(tenantId: string) {
  try {
    return await prisma.platformIpAllowlist.findMany({
      where: { platformTenantId: tenantId },
      orderBy: { createdAt: 'asc' },
    });
  } catch {
    return [];
  }
}

export async function isIpAllowedForTenant(tenantId: string | null | undefined, ip: string): Promise<boolean> {
  if (!tenantId) return true;
  const entries = await listIpAllowlist(tenantId);
  if (!entries.length) return true; // empty = allow all
  return entries.some((e) => ipMatchesCidr(ip, e.cidr));
}
