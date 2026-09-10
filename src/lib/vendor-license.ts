/**
 * Vendor license key helpers (hub + client).
 * Plain keys are shown once at creation; only SHA-256 hashes are stored.
 */
import { createHash, randomBytes } from 'crypto';

export function hashLicenseKey(key: string): string {
  return createHash('sha256').update(key.trim()).digest('hex');
}

/** Format: DLQ-XXXX-XXXX-XXXX-XXXX (base32-ish uppercase hex chunks). */
export function generateLicenseKey(): { key: string; keyPrefix: string; keyHash: string } {
  const raw = randomBytes(16).toString('hex').toUpperCase();
  const parts = [raw.slice(0, 4), raw.slice(4, 8), raw.slice(8, 12), raw.slice(12, 16)];
  const key = `DLQ-${parts.join('-')}`;
  return {
    key,
    keyPrefix: `DLQ-${parts[0]}`,
    keyHash: hashLicenseKey(key),
  };
}

export function extractLicenseKeyFromRequest(request: Request): string | null {
  const header = request.headers.get('x-platform-license-key');
  if (header?.trim()) return header.trim();
  const auth = request.headers.get('authorization');
  if (auth?.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim() || null;
  }
  return null;
}

export function isVendorHubMode(): boolean {
  const v = (process.env.PLATFORM_VENDOR_MODE || '')
    .replace(/\\r|\\n|\r|\n/g, '')
    .trim()
    .toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

export function getClientLicenseConfig() {
  return {
    licenseKey: process.env.PLATFORM_LICENSE_KEY?.trim() || '',
    hubUrl: (process.env.PLATFORM_VENDOR_HUB_URL || '').replace(/\/$/, ''),
    installId: process.env.PLATFORM_INSTALL_ID?.trim() || '',
    vendorMode: isVendorHubMode(),
  };
}
