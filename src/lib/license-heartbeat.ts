/**
 * Fire-and-forget license heartbeat for client installs.
 * Soft / best-effort — never blocks the UI.
 */
'use client';

const LS_KEY = 'platform-license-heartbeat-at';
const MIN_INTERVAL_MS = 20 * 60 * 60 * 1000; // ~20h client-side throttle

export async function maybeSendLicenseHeartbeat(opts?: {
  operatorEmail?: string | null;
  tenantCount?: number;
  force?: boolean;
}): Promise<void> {
  try {
    if (!opts?.force) {
      const last = Number(localStorage.getItem(LS_KEY) || 0);
      if (last && Date.now() - last < MIN_INTERVAL_MS) return;
    }

    const res = await fetch('/api/platform/license/heartbeat-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operatorEmail: opts?.operatorEmail ?? null,
        tenantCount: opts?.tenantCount,
      }),
    });
    if (res.ok || res.status === 204) {
      localStorage.setItem(LS_KEY, String(Date.now()));
    }
  } catch {
    // ignore
  }
}
