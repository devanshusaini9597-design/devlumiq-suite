/**
 * Enterprise BYOK credential helpers for HRMS (companyId-scoped).
 */
import { prisma } from '@/lib/prisma';
import { decrypt, encrypt } from '@/lib/encryption';

const ENC_PREFIX = 'enc:';

export function encryptSecret(plaintext: string): string {
  try {
    return ENC_PREFIX + encrypt(plaintext);
  } catch {
    // Never store credentials in plaintext. Surface a clear config error instead.
    throw new Error(
      'Credential encryption unavailable — set ENCRYPTION_KEY (64-char hex) on the server.',
    );
  }
}

export function revealSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (stored.startsWith(ENC_PREFIX)) {
    try {
      return decrypt(stored.slice(ENC_PREFIX.length));
    } catch {
      return null;
    }
  }
  return stored;
}

export async function getCompanyIntegrationSecret(
  companyId: string,
  provider: string,
): Promise<{ token: string | null; metadata: Record<string, unknown>; enabled: boolean }> {
  const row = await prisma.integrationConfig.findUnique({
    where: { companyId_provider: { companyId, provider } },
  });
  if (!row) return { token: null, metadata: {}, enabled: false };
  return {
    token: revealSecret(row.accessToken),
    metadata: (row.metadata as Record<string, unknown>) || {},
    enabled: row.enabled,
  };
}
