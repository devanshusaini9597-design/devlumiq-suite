/**
 * Short-lived cross-app handoff tokens.
 * Landing cannot set cookies on separate *.vercel.app hosts — so portal launch
 * redirects through /api/auth/platform-handoff on ATS/HRMS to mint local sessions.
 */
import { createHash, randomBytes } from 'crypto';
import jwt from 'jsonwebtoken';

const HANDOFF_PURPOSE = 'platform_app_handoff' as const;
const HANDOFF_TTL_SEC = 90;

function getHandoffSecret(): string {
  const secret = process.env.PLATFORM_SESSION_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('PLATFORM_SESSION_SECRET or JWT_SECRET must be set for app handoff');
  }
  return secret;
}

export type HandoffApp = 'ats' | 'hrms';

export interface PlatformHandoffPayload {
  purpose: typeof HANDOFF_PURPOSE;
  app: HandoffApp;
  email: string;
  name: string;
  role: string;
  tokenVersion?: number;
  atsUserId?: string;
  organizationId?: string | null;
  hrmsAuthUserId?: string;
  jti: string;
}

export function signPlatformHandoff(
  input: Omit<PlatformHandoffPayload, 'purpose' | 'jti'> & { jti?: string },
): string {
  const payload: PlatformHandoffPayload = {
    purpose: HANDOFF_PURPOSE,
    app: input.app,
    email: input.email,
    name: input.name,
    role: input.role,
    tokenVersion: input.tokenVersion ?? 0,
    atsUserId: input.atsUserId,
    organizationId: input.organizationId ?? null,
    hrmsAuthUserId: input.hrmsAuthUserId,
    jti: input.jti || randomBytes(16).toString('hex'),
  };
  return jwt.sign(payload, getHandoffSecret(), { expiresIn: HANDOFF_TTL_SEC });
}

export function verifyPlatformHandoff(token: string, expectedApp: HandoffApp): PlatformHandoffPayload | null {
  try {
    const payload = jwt.verify(token, getHandoffSecret()) as PlatformHandoffPayload;
    if (payload.purpose !== HANDOFF_PURPOSE) return null;
    if (payload.app !== expectedApp) return null;
    if (!payload.email || !payload.role) return null;
    if (expectedApp === 'ats' && !payload.atsUserId) return null;
    if (expectedApp === 'hrms' && !payload.hrmsAuthUserId) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Allow only relative in-app paths (no open redirects). */
export function safeAppNextPath(app: HandoffApp, raw: string | null | undefined): string {
  const fallback = app === 'ats' ? '/dashboard' : '/hrms/dashboard';
  if (!raw || typeof raw !== 'string') return fallback;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return fallback;
  }
  if (app === 'ats') {
    if (path === '/dashboard' || path.startsWith('/dashboard/')) return path;
    return fallback;
  }
  if (path === '/hrms/dashboard' || path.startsWith('/hrms/')) return path;
  return fallback;
}

export function handoffFingerprint(token: string): string {
  return createHash('sha256').update(token).digest('hex').slice(0, 12);
}
