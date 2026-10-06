/**
 * Enterprise BYOK credential resolution for ATS.
 *
 * Priority (per org):
 *   1. OrgApiKeyConfig vault (AES-GCM encrypted)
 *   2. IntegrationConfig.accessToken (plaintext or enc:… prefixed)
 *   3. Host env fallback (single-tenant / platform defaults)
 *
 * Never log secret values.
 */
import { prisma } from '@/lib/prisma';
import { decrypt, encrypt } from '@/lib/encryption';
import { supportMailbox } from '@/lib/product';

export type ByokProvider =
  | 'openai'
  | 'checkr'
  | 'smtp'
  | 'whatsapp'
  | 'docusign'
  | 'razorpayx'
  | 'cashfree'
  | 'linkedin'
  | 'indeed'
  | 'naukri'
  | 'zapier'
  | 'twilio'
  | 'sendgrid'
  | 'ses'
  | 'judge0'
  | 'recall'
  | 'vapid';

/** Providers allowed in Settings → API Keys vault UI */
export const VAULT_PROVIDERS: ByokProvider[] = [
  'openai',
  'checkr',
  'smtp',
  'whatsapp',
  'docusign',
  'twilio',
  'sendgrid',
  'ses',
  'judge0',
  'recall',
  'vapid',
];

const ENV_FALLBACK: Partial<Record<ByokProvider, string>> = {
  openai: 'OPENAI_API_KEY',
  checkr: 'CHECKR_API_KEY',
  smtp: 'SMTP_PASS',
  whatsapp: 'WHATSAPP_TOKEN',
  docusign: 'DOCUSIGN_CLIENT_SECRET',
  linkedin: 'LINKEDIN_JOBS_ACCESS_TOKEN',
  indeed: 'INDEED_API_KEY',
  naukri: 'NAUKRI_API_KEY',
  zapier: 'ZAPIER_WEBHOOK_URL',
  twilio: 'TWILIO_AUTH_TOKEN',
  sendgrid: 'SENDGRID_API_KEY',
  ses: 'SES_WEBHOOK_SECRET',
  judge0: 'JUDGE0_API_KEY',
  recall: 'RECALL_API_KEY',
  vapid: 'VAPID_PRIVATE_KEY',
};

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

/** Decrypt IntegrationConfig tokens that were written with enc: prefix; else return as-is. */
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

/** Parse vault blob that may be plain secret or JSON object. */
export function parseVaultBlob(raw: string): { secret: string; meta: Record<string, unknown> } {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const secret =
        (typeof obj.authToken === 'string' && obj.authToken) ||
        (typeof obj.apiKey === 'string' && obj.apiKey) ||
        (typeof obj.password === 'string' && obj.password) ||
        (typeof obj.secret === 'string' && obj.secret) ||
        (typeof obj.privateKey === 'string' && obj.privateKey) ||
        trimmed;
      return { secret: String(secret), meta: obj };
    } catch {
      /* fall through */
    }
  }
  return { secret: trimmed, meta: {} };
}

async function fromVault(organizationId: string, provider: string): Promise<string | null> {
  if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length !== 64) {
    return null;
  }
  const row = await prisma.orgApiKeyConfig.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });
  if (!row?.isActive || !row.encryptedKey) return null;
  try {
    return decrypt(row.encryptedKey);
  } catch {
    return null;
  }
}

async function fromIntegrationConfig(
  organizationId: string,
  provider: string,
): Promise<{ token: string | null; metadata: Record<string, unknown>; webhookUrl: string | null; enabled: boolean }> {
  const row = await prisma.integrationConfig.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });
  if (!row) {
    return { token: null, metadata: {}, webhookUrl: null, enabled: false };
  }
  return {
    token: revealSecret(row.accessToken),
    metadata: (row.metadata as Record<string, unknown>) || {},
    webhookUrl: row.webhookUrl,
    enabled: row.enabled,
  };
}

export interface ResolvedCredential {
  secret: string;
  source: 'vault' | 'integration_config' | 'env';
  metadata: Record<string, unknown>;
  webhookUrl: string | null;
}

/**
 * Resolve a secret for an organization. Returns null if nothing configured.
 */
export async function resolveOrgCredential(
  organizationId: string | null | undefined,
  provider: ByokProvider,
  opts?: { requireEnabled?: boolean; envFallback?: boolean },
): Promise<ResolvedCredential | null> {
  const requireEnabled = opts?.requireEnabled ?? false;
  const envFallback = opts?.envFallback ?? true;

  if (organizationId) {
    const vault = await fromVault(organizationId, provider);
    if (vault) {
      const cfg = await fromIntegrationConfig(organizationId, provider);
      const parsed = parseVaultBlob(vault);
      return {
        secret: parsed.secret,
        source: 'vault',
        metadata: { ...cfg.metadata, ...parsed.meta },
        webhookUrl: cfg.webhookUrl,
      };
    }

    const cfg = await fromIntegrationConfig(organizationId, provider);
    if (cfg.token && (!requireEnabled || cfg.enabled)) {
      const parsed = parseVaultBlob(cfg.token);
      return {
        secret: parsed.secret,
        source: 'integration_config',
        metadata: { ...cfg.metadata, ...parsed.meta },
        webhookUrl: cfg.webhookUrl,
      };
    }
  }

  if (envFallback) {
    const envName = ENV_FALLBACK[provider];
    const envVal = envName ? process.env[envName] : undefined;
    if (envVal) {
      return { secret: envVal, source: 'env', metadata: {}, webhookUrl: null };
    }
  }

  return null;
}

/** Checkr API key for org (Basic auth style uses key as username). */
export async function resolveCheckrApiKey(organizationId: string | null | undefined): Promise<string | null> {
  const cred = await resolveOrgCredential(organizationId, 'checkr');
  return cred?.secret ?? null;
}

export async function resolveOpenAIKey(organizationId: string | null | undefined): Promise<string | null> {
  const cred = await resolveOrgCredential(organizationId, 'openai');
  return cred?.secret ?? null;
}

export async function resolveWhatsAppCreds(
  organizationId: string,
): Promise<{ token: string; phoneNumberId: string } | null> {
  const cred = await resolveOrgCredential(organizationId, 'whatsapp', { requireEnabled: true });
  if (!cred) {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (token && phoneNumberId) return { token, phoneNumberId };
    return null;
  }
  const phoneNumberId =
    (cred.metadata.phoneNumberId as string | undefined) ||
    process.env.WHATSAPP_PHONE_NUMBER_ID ||
    '';
  if (!phoneNumberId) return null;
  return { token: cred.secret, phoneNumberId };
}

export type TwilioCreds = {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
  source: ResolvedCredential['source'];
};

/** Twilio SMS: auth token from vault/integration; SID + from-number in metadata or env. */
export async function resolveTwilioCreds(
  organizationId?: string | null,
): Promise<TwilioCreds | null> {
  const cred = organizationId
    ? await resolveOrgCredential(organizationId, 'twilio')
    : null;

  const accountSid =
    (cred?.metadata.accountSid as string | undefined) ||
    (cred?.metadata.TWILIO_ACCOUNT_SID as string | undefined) ||
    process.env.TWILIO_ACCOUNT_SID ||
    '';
  const phoneNumber =
    (cred?.metadata.phoneNumber as string | undefined) ||
    (cred?.metadata.from as string | undefined) ||
    (cred?.metadata.TWILIO_PHONE_NUMBER as string | undefined) ||
    process.env.TWILIO_PHONE_NUMBER ||
    '';
  const authToken = cred?.secret || process.env.TWILIO_AUTH_TOKEN || '';

  if (!accountSid || !authToken || !phoneNumber) return null;
  return {
    accountSid,
    authToken,
    phoneNumber,
    source: cred?.source || 'env',
  };
}

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName?: string;
  fromEmail?: string;
  source: ResolvedCredential['source'] | 'env';
};

/** SMTP BYOK: password from vault; host/user/port in metadata or env. */
export async function resolveSmtpConfig(
  organizationId?: string | null,
): Promise<SmtpConfig | null> {
  const cred = organizationId
    ? await resolveOrgCredential(organizationId, 'smtp')
    : null;

  const host =
    (cred?.metadata.host as string | undefined) ||
    (cred?.metadata.SMTP_HOST as string | undefined) ||
    process.env.SMTP_HOST ||
    '';
  const user =
    (cred?.metadata.user as string | undefined) ||
    (cred?.metadata.SMTP_USER as string | undefined) ||
    process.env.SMTP_USER ||
    '';
  const pass = cred?.secret || process.env.SMTP_PASS || '';
  const port = parseInt(
    String(
      cred?.metadata.port ??
        cred?.metadata.SMTP_PORT ??
        process.env.SMTP_PORT ??
        '587',
    ),
    10,
  );
  const secureRaw = cred?.metadata.secure ?? cred?.metadata.SMTP_SECURE ?? process.env.SMTP_SECURE;
  const secure = secureRaw === true || secureRaw === 'true' || Number(port) === 465;

  if (!host || !user || !pass) {
    // SendGrid as SMTP alternative
    const sg = organizationId
      ? await resolveOrgCredential(organizationId, 'sendgrid')
      : null;
    const sgKey = sg?.secret || process.env.SENDGRID_API_KEY || '';
    if (sgKey) {
      return {
        host: 'smtp.sendgrid.net',
        port: 587,
        secure: false,
        user: 'apikey',
        pass: sgKey,
        fromName:
          (sg?.metadata.fromName as string | undefined) ||
          process.env.FROM_NAME ||
          'Recruitment Team',
        fromEmail:
          (sg?.metadata.fromEmail as string | undefined) ||
          process.env.SENDGRID_FROM_EMAIL ||
          process.env.SMTP_FROM ||
          process.env.SMTP_USER ||
          undefined,
        source: sg?.source || 'env',
      };
    }
    return null;
  }

  return {
    host,
    port: Number.isFinite(port) ? port : 587,
    secure,
    user,
    pass,
    fromName:
      (cred?.metadata.fromName as string | undefined) ||
      process.env.FROM_NAME ||
      'Recruitment Team',
    fromEmail:
      (cred?.metadata.fromEmail as string | undefined) ||
      (cred?.metadata.from as string | undefined) ||
      user,
    source: cred?.source || 'env',
  };
}

export async function resolveJudge0Config(
  organizationId?: string | null,
): Promise<{ apiUrl: string; apiKey: string | null } | null> {
  const cred = organizationId
    ? await resolveOrgCredential(organizationId, 'judge0')
    : null;
  const apiUrl = (
    (cred?.metadata.apiUrl as string | undefined) ||
    (cred?.metadata.JUDGE0_API_URL as string | undefined) ||
    process.env.JUDGE0_API_URL ||
    ''
  )
    .trim()
    .replace(/\/$/, '');
  if (!apiUrl) return null;
  const apiKey = cred?.secret || process.env.JUDGE0_API_KEY || null;
  return { apiUrl, apiKey: apiKey || null };
}

export async function resolveRecallApiKeyByok(
  organizationId?: string | null,
): Promise<string | null> {
  // Vault / integration first (true BYOK), then env
  if (organizationId) {
    const cred = await resolveOrgCredential(organizationId, 'recall', { envFallback: false });
    if (cred?.secret) return cred.secret;
  }
  return (process.env.RECALL_API_KEY || '').trim() || null;
}

export async function resolveVapidDetails(
  organizationId?: string | null,
): Promise<{ publicKey: string; privateKey: string; subject: string } | null> {
  const cred = organizationId
    ? await resolveOrgCredential(organizationId, 'vapid')
    : null;
  const privateKey =
    cred?.secret || process.env.VAPID_PRIVATE_KEY || '';
  const publicKey =
    (cred?.metadata.publicKey as string | undefined) ||
    (cred?.metadata.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string | undefined) ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    '';
  const subject =
    (cred?.metadata.subject as string | undefined) ||
    process.env.VAPID_SUBJECT ||
    `mailto:${supportMailbox()}`;
  if (!privateKey || !publicKey) return null;
  return { publicKey, privateKey, subject };
}

export async function resolveSendGridWebhookKey(
  organizationId?: string | null,
): Promise<string | null> {
  if (organizationId) {
    const cred = await resolveOrgCredential(organizationId, 'sendgrid', { envFallback: false });
    const fromMeta =
      (cred?.metadata.webhookVerificationKey as string | undefined) ||
      (cred?.metadata.SENDGRID_WEBHOOK_VERIFICATION_KEY as string | undefined);
    if (fromMeta) return fromMeta;
  }
  return (process.env.SENDGRID_WEBHOOK_VERIFICATION_KEY || '').trim() || null;
}
