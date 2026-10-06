/**
 * Environment variable validation.
 * Call validateEnv() once at startup (e.g., in instrumentation.ts or layout.tsx server side).
 * In production, missing required vars throw immediately so the deployment fails fast.
 */

const REQUIRED_PROD = ['JWT_SECRET', 'DATABASE_URL', 'NEXT_PUBLIC_APP_URL'] as const;

const OPTIONAL_WITH_WARNINGS = [
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
] as const;

function assertProductionFileStorage(): void {
  const provider = (process.env.FILE_STORAGE_PROVIDER || 'local').toLowerCase();
  if (provider === 'local') {
    throw new Error(
      '[env] FILE_STORAGE_PROVIDER=local is not allowed in production (ephemeral disks lose uploads). ' +
        'Set FILE_STORAGE_PROVIDER=s3 or FILE_STORAGE_PROVIDER=r2 with the matching credentials.',
    );
  }
  if (provider === 's3') {
    const needed = ['AWS_S3_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
    const missing = needed.filter((k) => !process.env[k]);
    if (missing.length) {
      throw new Error(`[env] S3 storage selected but missing: ${missing.join(', ')}`);
    }
  }
  if (provider === 'r2') {
    const needed = ['R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'];
    const missing = needed.filter((k) => !process.env[k]);
    if (missing.length) {
      throw new Error(`[env] R2 storage selected but missing: ${missing.join(', ')}`);
    }
  }
}

export function validateEnv(): void {
  // `next build` sets NODE_ENV=production; skip storage/runtime checks during compile.
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  if (process.env.NODE_ENV !== 'production') return;

  const missing = REQUIRED_PROD.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `[env] Missing required environment variables: ${missing.join(', ')}. ` +
        'Set them in your deployment environment before starting.',
    );
  }

  // Allow explicit override for persistent VPS deployments that keep local disk.
  if (process.env.ALLOW_LOCAL_FILE_STORAGE !== 'true') {
    assertProductionFileStorage();
  }

  for (const key of OPTIONAL_WITH_WARNINGS) {
    if (!process.env[key]) {
      // Optional variable missing — silently continue
    }
  }
}

/** Type-safe env accessors (throw in production if missing) */
export const env = {
  get JWT_SECRET() {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable must be set');
    }
    return process.env.JWT_SECRET;
  },
  get DATABASE_URL() {
    return process.env.DATABASE_URL!;
  },
  get APP_URL() {
    const v = process.env.NEXT_PUBLIC_APP_URL || '';
    if (v && !/localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(v)) return v.replace(/\/$/, '');
    if (process.env.NODE_ENV === 'production') return 'https://ats.workflow.mk';
    return (v || 'http://localhost:3000').replace(/\/$/, '');
  },
  get SMTP_HOST() { return process.env.SMTP_HOST; },
  get SMTP_PORT() { return Number(process.env.SMTP_PORT) || 587; },
  get SMTP_SECURE() { return process.env.SMTP_SECURE === 'true'; },
  get SMTP_USER() { return process.env.SMTP_USER; },
  get SMTP_PASS() { return process.env.SMTP_PASS; },
  get FROM_EMAIL() { return process.env.FROM_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@localhost'; },
  get FROM_NAME() { return process.env.FROM_NAME || process.env.SMTP_FROM_NAME || process.env.NEXT_PUBLIC_PRODUCT_NAME || 'Workflow'; },
  isProd: process.env.NODE_ENV === 'production',
};
