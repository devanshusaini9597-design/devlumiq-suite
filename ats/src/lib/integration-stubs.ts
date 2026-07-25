/**
 * Integration stub policy.
 * Production fails closed (no fake external IDs) unless ALLOW_INTEGRATION_STUBS=true.
 * Development/staging may stub for local demos.
 */
export function allowIntegrationStubs(): boolean {
  if (process.env.ALLOW_INTEGRATION_STUBS === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}
