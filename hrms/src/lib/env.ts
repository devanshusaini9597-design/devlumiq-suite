/**
 * Environment variable validation for HRMS.
 * Call validateEnv() once at startup (e.g. from src/app/layout.tsx).
 * There is no instrumentation.ts in this app — wire via layout instead.
 *
 * In production, missing required vars throw immediately so the deployment fails fast.
 */

const REQUIRED_PROD = ['SESSION_SECRET', 'DATABASE_URL', 'NEXT_PUBLIC_APP_URL'] as const;

function assertProductionFileStorage(): void {
  const provider = (process.env.FILE_STORAGE_PROVIDER || 'local').toLowerCase();
  if (provider === 'local') {
    throw new Error(
      '[env] FILE_STORAGE_PROVIDER=local is not allowed in production (ephemeral disks lose uploads). ' +
        'Set FILE_STORAGE_PROVIDER=s3 or FILE_STORAGE_PROVIDER=r2 with the matching credentials, ' +
        'or ALLOW_LOCAL_FILE_STORAGE=true for persistent VPS disks only.',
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

  // Prefer SESSION_SECRET (used by server-auth). Accept JWT_SECRET as alias for deploy templates.
  if (!process.env.SESSION_SECRET && process.env.JWT_SECRET) {
    process.env.SESSION_SECRET = process.env.JWT_SECRET;
  }

  const missing = REQUIRED_PROD.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `[env] Missing required environment variables: ${missing.join(', ')}. ` +
        'Set them in your deployment environment before starting.',
    );
  }

  if (process.env.ALLOW_LOCAL_FILE_STORAGE !== 'true') {
    assertProductionFileStorage();
  }
}

/** Type-safe env accessors */
export const env = {
  get SESSION_SECRET() {
    const s = process.env.SESSION_SECRET || process.env.JWT_SECRET;
    if (!s) {
      throw new Error('SESSION_SECRET environment variable must be set');
    }
    return s;
  },
  get DATABASE_URL() {
    return process.env.DATABASE_URL!;
  },
  get APP_URL() {
    const v = process.env.NEXT_PUBLIC_APP_URL || '';
    if (v && !/localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0/i.test(v)) return v.replace(/\/$/, '');
    if (process.env.NODE_ENV === 'production') return 'https://hr.workflow.mk';
    return (v || 'http://localhost:3002').replace(/\/$/, '');
  },
  isProd: process.env.NODE_ENV === 'production',
};
