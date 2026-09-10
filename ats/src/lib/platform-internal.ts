/**
 * Shared authorization for platform control-plane (landing Super Admin) calls.
 *
 * The landing "Platform Command Center" orchestrates cross-app operations
 * (impersonate, module toggle, plan override, tenant details) by calling these
 * internal endpoints with a shared service secret. This is server-to-server
 * only — never exposed to a browser session.
 */
import { NextRequest } from 'next/server';

export function isPlatformServiceRequest(request: NextRequest): boolean {
  // Dedicated control-plane secret only — do NOT fall back to HRMS_SYNC_SECRET
  // (that secret is for hire→employee sync and must stay separately rotatable).
  const secret = process.env.PLATFORM_SERVICE_SECRET;
  if (!secret || secret.length < 16) return false;
  const provided = request.headers.get('x-platform-service-secret') || '';
  if (!provided || provided.length !== secret.length) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { timingSafeEqual } = require('crypto') as typeof import('crypto');
    return timingSafeEqual(Buffer.from(provided), Buffer.from(secret));
  } catch {
    return provided === secret;
  }
}
