/**
 * Push integration connection status to the landing shared store.
 * Fire-and-forget — never block the user-facing save path.
 */
import { getLandingUrl } from '@/lib/platform-urls';

export function notifyPlatformIntegrationSync(opts: {
  app: 'ATS' | 'HRMS';
  orgId?: string;
  companyId?: string;
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  externalId?: string | null;
}): void {
  const secret = process.env.PLATFORM_SERVICE_SECRET;
  if (!secret || secret.length < 16) return;

  const landing = getLandingUrl();
  if (!landing) return;

  void fetch(`${landing}/api/platform/internal/integrations/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-platform-service-secret': secret,
    },
    body: JSON.stringify({
      app: opts.app,
      orgId: opts.orgId,
      companyId: opts.companyId,
      provider: opts.provider,
      enabled: opts.enabled,
      hasToken: opts.hasToken,
      externalId: opts.externalId ?? null,
    }),
    signal: AbortSignal.timeout(8000),
  }).catch((err) => {
    console.warn('[platform-integration-sync]', err instanceof Error ? err.message : err);
  });
}
