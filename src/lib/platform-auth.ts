/**
 * Unified platform session — single identity across landing, ATS, and HRMS.
 */
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from './blog-db';

export const PLATFORM_SESSION_COOKIE = 'platform_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  const secret = process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('PLATFORM_SESSION_SECRET or JWT_SECRET must be set on the landing app');
  }
  return secret;
}

export interface PlatformSessionPayload {
  platformUserId: string;
  email: string;
  name: string;
  role: string;
  platformTenantId?: string | null;
  atsUserId?: string | null;
  hrmsAuthUserId?: string | null;
  atsOrgId?: string | null;
  hrmsCompanyId?: string | null;
  tokenVersion?: number;
}

export function signPlatformSession(payload: Omit<PlatformSessionPayload, 'tokenVersion'> & { tokenVersion?: number }): string {
  return jwt.sign({ ...payload, tokenVersion: payload.tokenVersion ?? 0 }, getSecret(), { expiresIn: '7d' });
}

export function verifyPlatformSession(token: string): PlatformSessionPayload | null {
  try {
    return jwt.verify(token, getSecret()) as PlatformSessionPayload;
  } catch {
    return null;
  }
}

export function platformCookieDomain(): string | undefined {
  const domain = process.env.SESSION_COOKIE_DOMAIN?.trim();
  if (!domain || domain === 'localhost') return undefined;
  return domain.startsWith('.') ? domain : `.${domain}`;
}

export function platformCookieOptions(maxAge = SESSION_MAX_AGE) {
  const domain = platformCookieDomain();
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge,
    path: '/',
    ...(domain ? { domain } : {}),
  };
}

export interface PlatformUserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  platformTenantId: string | null;
  atsUserId: string | null;
  hrmsAuthUserId: string | null;
  tokenVersion: number;
  platformTenant?: {
    id: string;
    name: string;
    atsOrgId: string | null;
    hrmsCompanyId: string | null;
    isSuspended: boolean;
  } | null;
}

export async function getPlatformSession(): Promise<PlatformUserRecord | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(PLATFORM_SESSION_COOKIE)?.value;
    if (!token) return null;

    const payload = verifyPlatformSession(token);
    if (!payload?.platformUserId) return null;

    const user = await prisma.platformUser.findUnique({
      where: { id: payload.platformUserId },
      include: { platformTenant: true },
    });

    if (!user || !user.isActive) return null;
    if (payload.tokenVersion !== undefined && user.tokenVersion !== payload.tokenVersion) return null;
    if (user.platformTenant?.isSuspended && user.role !== 'SUPER_ADMIN') return null;

    return user;
  } catch (error) {
    console.error('[platform-auth] getPlatformSession error:', error);
    return null;
  }
}

export function requirePlatformServiceSecret(request: Request): boolean {
  const configured = process.env.PLATFORM_SERVICE_SECRET || process.env.HRMS_SYNC_SECRET;
  if (!configured) return false;
  return request.headers.get('x-platform-service-secret') === configured;
}
