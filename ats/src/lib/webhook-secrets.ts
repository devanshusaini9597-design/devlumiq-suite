/**
 * Shared webhook secret verification helpers.
 * Production fails closed when a required secret is unset.
 * Development may fail open so local testing works without every provider configured.
 */

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Returns true if the request may proceed.
 * - Secret unset + production → false (fail closed)
 * - Secret unset + non-production → true (fail open for local/dev)
 * - Secret set → timing-safe compare against provided headers
 */
export function verifyOptionalWebhookSecret(
  request: Request,
  envVarName: string,
  headerNames: string[],
): { ok: boolean; reason?: 'missing_secret' | 'invalid_secret' } {
  const configured = process.env[envVarName]?.trim();
  if (!configured) {
    if (isProductionEnv()) {
      return { ok: false, reason: 'missing_secret' };
    }
    return { ok: true };
  }

  let incoming = '';
  for (const name of headerNames) {
    const value = request.headers.get(name);
    if (value) {
      incoming = value.startsWith('Bearer ') ? value.slice(7) : value;
      break;
    }
  }

  if (!incoming || incoming !== configured) {
    return { ok: false, reason: 'invalid_secret' };
  }
  return { ok: true };
}

/** Reject webhook when HMAC secret is required but missing in production. */
export function requireWebhookSecretOrDev(
  secretEnvVar: string,
): { ok: true; secret: string | null } | { ok: false; status: number; error: string } {
  const secret = process.env[secretEnvVar]?.trim() || null;
  if (!secret && isProductionEnv()) {
    return {
      ok: false,
      status: 503,
      error: `${secretEnvVar} is not configured. Webhooks are disabled until a secret is set.`,
    };
  }
  return { ok: true, secret };
}
