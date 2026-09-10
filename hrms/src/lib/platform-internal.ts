/**
 * Shared authorization for platform control-plane (landing Super Admin) calls.
 * Server-to-server only, authenticated by the shared platform service secret.
 */
import { NextRequest } from 'next/server';

export function isPlatformServiceRequest(request: NextRequest): boolean {
  // Dedicated control-plane secret only — do NOT fall back to HRMS_SYNC_SECRET.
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
