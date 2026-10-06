/** MySQL statements the landing app runs itself (no cPanel SQL, no prisma CLI). */

export function dbProviderFromUrl(url: string | undefined): 'mysql' | 'postgres' | 'sqlite' | 'unknown' {
  const u = (url || '').toLowerCase();
  if (u.startsWith('mysql')) return 'mysql';
  if (u.startsWith('postgres')) return 'postgres';
  if (u.startsWith('file:') || u.includes('sqlite')) return 'sqlite';
  return 'unknown';
}

export function mysqlPlatformEnsureStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS \`PlatformTenant\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`name\` VARCHAR(191) NOT NULL,
      \`slug\` VARCHAR(191) NOT NULL,
      \`atsOrgId\` VARCHAR(191) NULL,
      \`hrmsCompanyId\` VARCHAR(191) NULL,
      \`ownerUserId\` VARCHAR(191) NULL,
      \`isSuspended\` TINYINT(1) NOT NULL DEFAULT 0,
      \`suspendedAt\` DATETIME(3) NULL,
      \`atsPlan\` VARCHAR(191) NOT NULL DEFAULT 'FREE',
      \`hrmsPlan\` VARCHAR(191) NOT NULL DEFAULT 'FREE',
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`PlatformTenant_slug_key\` (\`slug\`)
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS \`PlatformUser\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`email\` VARCHAR(191) NOT NULL,
      \`passwordHash\` VARCHAR(191) NOT NULL,
      \`name\` VARCHAR(191) NOT NULL,
      \`platformTenantId\` VARCHAR(191) NULL,
      \`atsUserId\` VARCHAR(191) NULL,
      \`hrmsAuthUserId\` VARCHAR(191) NULL,
      \`role\` VARCHAR(191) NOT NULL DEFAULT 'TENANT_ADMIN',
      \`isActive\` TINYINT(1) NOT NULL DEFAULT 1,
      \`mustChangePassword\` TINYINT(1) NOT NULL DEFAULT 0,
      \`inviteToken\` VARCHAR(191) NULL,
      \`inviteTokenExpiry\` DATETIME(3) NULL,
      \`tokenVersion\` INT NOT NULL DEFAULT 0,
      \`lastLoginAt\` DATETIME(3) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`PlatformUser_email_key\` (\`email\`)
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS \`PlatformUserSession\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`userId\` VARCHAR(191) NOT NULL,
      \`ipAddress\` VARCHAR(191) NULL,
      \`userAgent\` VARCHAR(191) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`lastSeenAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`expiresAt\` DATETIME(3) NOT NULL,
      \`revokedAt\` DATETIME(3) NULL,
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    `ALTER TABLE \`PlatformUser\` ADD COLUMN IF NOT EXISTS \`mustChangePassword\` TINYINT(1) NOT NULL DEFAULT 0`,
    `ALTER TABLE \`PlatformUser\` ADD COLUMN IF NOT EXISTS \`inviteToken\` VARCHAR(191) NULL`,
    `ALTER TABLE \`PlatformUser\` ADD COLUMN IF NOT EXISTS \`inviteTokenExpiry\` DATETIME(3) NULL`,
    `ALTER TABLE \`PlatformUser\` ADD COLUMN IF NOT EXISTS \`tokenVersion\` INT NOT NULL DEFAULT 0`,
    `ALTER TABLE \`PlatformUser\` ADD COLUMN IF NOT EXISTS \`lastLoginAt\` DATETIME(3) NULL`,
    `ALTER TABLE \`PlatformTenant\` ADD COLUMN IF NOT EXISTS \`ownerUserId\` VARCHAR(191) NULL`,
  ];
}

export function coerceBool(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

export function coercePlatformUserRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    email: String(row.email),
    passwordHash: String(row.passwordHash ?? ''),
    name: String(row.name ?? ''),
    role: String(row.role ?? 'TENANT_ADMIN'),
    isActive: row.isActive === undefined ? true : coerceBool(row.isActive),
    platformTenantId: row.platformTenantId ? String(row.platformTenantId) : null,
    atsUserId: row.atsUserId ? String(row.atsUserId) : null,
    hrmsAuthUserId: row.hrmsAuthUserId ? String(row.hrmsAuthUserId) : null,
    mustChangePassword: coerceBool(row.mustChangePassword),
    tokenVersion: Number(row.tokenVersion ?? 0) || 0,
    platformTenant: null as null,
  };
}

export function parseLoginIntent(raw: unknown): 'workspace' | 'operator' {
  return raw === 'operator' ? 'operator' : 'workspace';
}

export function operatorLoginAllowed(role: string, intent: 'workspace' | 'operator'): boolean {
  if (intent === 'operator') return role === 'SUPER_ADMIN';
  return true;
}
