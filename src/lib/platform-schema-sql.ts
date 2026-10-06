/** MySQL self-heal for every landing Prisma model. CREATE + ALTER IF NOT EXISTS. */

export function dbProviderFromUrl(url: string | undefined): 'mysql' | 'postgres' | 'sqlite' | 'unknown' {
  const u = (url || '').toLowerCase();
  if (u.startsWith('mysql')) return 'mysql';
  if (u.startsWith('postgres')) return 'postgres';
  if (u.startsWith('file:') || u.includes('sqlite')) return 'sqlite';
  return 'unknown';
}

/** table -> column -> MySQL type (must include every scalar in prisma/schema.mysql.prisma) */
export const MYSQL_LANDING_COLUMNS: Record<string, Record<string, string>> = {
  BlogPost: {
    id: 'VARCHAR(191) NOT NULL',
    slug: 'VARCHAR(191) NOT NULL',
    title: 'VARCHAR(191) NOT NULL',
    excerpt: 'TEXT NOT NULL',
    content: 'TEXT NOT NULL',
    coverGradient: "VARCHAR(191) NOT NULL DEFAULT 'from-teal-500 to-cyan-600'",
    category: "VARCHAR(191) NOT NULL DEFAULT 'General'",
    readTime: "VARCHAR(191) NOT NULL DEFAULT '5 min read'",
    featured: 'TINYINT(1) NOT NULL DEFAULT 0',
    published: 'TINYINT(1) NOT NULL DEFAULT 0',
    publishedAt: 'DATETIME(3) NULL',
    titleMk: 'TEXT NULL',
    excerptMk: 'TEXT NULL',
    contentMk: 'TEXT NULL',
    categoryMk: 'VARCHAR(191) NULL',
    readTimeMk: 'VARCHAR(191) NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  AdminSession: {
    id: 'VARCHAR(191) NOT NULL',
    token: 'VARCHAR(191) NOT NULL',
    expiresAt: 'DATETIME(3) NOT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformTenant: {
    id: 'VARCHAR(191) NOT NULL',
    name: 'VARCHAR(191) NOT NULL',
    slug: 'VARCHAR(191) NOT NULL',
    atsOrgId: 'VARCHAR(191) NULL',
    hrmsCompanyId: 'VARCHAR(191) NULL',
    ownerUserId: 'VARCHAR(191) NULL',
    isSuspended: 'TINYINT(1) NOT NULL DEFAULT 0',
    suspendedAt: 'DATETIME(3) NULL',
    atsPlan: "VARCHAR(191) NOT NULL DEFAULT 'FREE'",
    hrmsPlan: "VARCHAR(191) NOT NULL DEFAULT 'FREE'",
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformIntegrationConnection: {
    id: 'VARCHAR(191) NOT NULL',
    platformTenantId: 'VARCHAR(191) NOT NULL',
    provider: 'VARCHAR(191) NOT NULL',
    app: 'VARCHAR(191) NOT NULL',
    status: "VARCHAR(191) NOT NULL DEFAULT 'disconnected'",
    enabled: 'TINYINT(1) NOT NULL DEFAULT 0',
    hasToken: 'TINYINT(1) NOT NULL DEFAULT 0',
    externalId: 'VARCHAR(191) NULL',
    lastSyncedAt: 'DATETIME(3) NULL',
    lastError: 'TEXT NULL',
    metadataJson: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformSsoConfig: {
    id: 'VARCHAR(191) NOT NULL',
    platformTenantId: 'VARCHAR(191) NOT NULL',
    provider: "VARCHAR(191) NOT NULL DEFAULT 'saml'",
    enabled: 'TINYINT(1) NOT NULL DEFAULT 0',
    autoProvision: 'TINYINT(1) NOT NULL DEFAULT 1',
    domain: 'VARCHAR(191) NULL',
    enforceSso: 'TINYINT(1) NOT NULL DEFAULT 0',
    metadataJson: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformDataResidency: {
    id: 'VARCHAR(191) NOT NULL',
    platformTenantId: 'VARCHAR(191) NOT NULL',
    primaryRegion: "VARCHAR(191) NOT NULL DEFAULT 'us-east'",
    backupRegion: 'VARCHAR(191) NULL',
    complianceJson: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformUser: {
    id: 'VARCHAR(191) NOT NULL',
    email: 'VARCHAR(191) NOT NULL',
    passwordHash: 'VARCHAR(191) NOT NULL',
    name: 'VARCHAR(191) NOT NULL',
    platformTenantId: 'VARCHAR(191) NULL',
    atsUserId: 'VARCHAR(191) NULL',
    hrmsAuthUserId: 'VARCHAR(191) NULL',
    role: "VARCHAR(191) NOT NULL DEFAULT 'TENANT_ADMIN'",
    isActive: 'TINYINT(1) NOT NULL DEFAULT 1',
    mustChangePassword: 'TINYINT(1) NOT NULL DEFAULT 0',
    inviteToken: 'VARCHAR(191) NULL',
    inviteTokenExpiry: 'DATETIME(3) NULL',
    tokenVersion: 'INT NOT NULL DEFAULT 0',
    lastLoginAt: 'DATETIME(3) NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformUserSession: {
    id: 'VARCHAR(191) NOT NULL',
    userId: 'VARCHAR(191) NOT NULL',
    ipAddress: 'VARCHAR(191) NULL',
    userAgent: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    lastSeenAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    expiresAt: 'DATETIME(3) NOT NULL',
    revokedAt: 'DATETIME(3) NULL',
  },
  PlatformIpAllowlist: {
    id: 'VARCHAR(191) NOT NULL',
    platformTenantId: 'VARCHAR(191) NOT NULL',
    cidr: 'VARCHAR(191) NOT NULL',
    label: 'VARCHAR(191) NULL',
    createdBy: 'VARCHAR(191) NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformAuditLog: {
    id: 'VARCHAR(191) NOT NULL',
    action: 'VARCHAR(191) NOT NULL',
    app: "VARCHAR(191) NOT NULL DEFAULT 'PLATFORM'",
    performedBy: 'VARCHAR(191) NOT NULL',
    performedByEmail: 'VARCHAR(191) NULL',
    targetTenantId: 'VARCHAR(191) NULL',
    targetTenantName: 'VARCHAR(191) NULL',
    metadata: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  VendorLicense: {
    id: 'VARCHAR(191) NOT NULL',
    keyHash: 'VARCHAR(191) NOT NULL',
    keyPrefix: 'VARCHAR(191) NOT NULL',
    label: 'VARCHAR(191) NOT NULL',
    clientName: 'VARCHAR(191) NULL',
    clientEmail: 'VARCHAR(191) NULL',
    status: "VARCHAR(191) NOT NULL DEFAULT 'ACTIVE'",
    maxInstalls: 'INT NOT NULL DEFAULT 1',
    notes: 'TEXT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    revokedAt: 'DATETIME(3) NULL',
  },
  VendorInstall: {
    id: 'VARCHAR(191) NOT NULL',
    licenseId: 'VARCHAR(191) NOT NULL',
    installId: 'VARCHAR(191) NOT NULL',
    domain: 'VARCHAR(191) NOT NULL',
    operatorEmail: 'VARCHAR(191) NULL',
    appVersion: 'VARCHAR(191) NULL',
    tenantCount: 'INT NOT NULL DEFAULT 0',
    lastSeenAt: 'DATETIME(3) NOT NULL',
    createdAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
  },
  PlatformSiteConfig: {
    id: 'VARCHAR(191) NOT NULL',
    key: 'VARCHAR(191) NOT NULL',
    value: 'TEXT NOT NULL',
    updatedAt: 'DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    updatedBy: 'VARCHAR(191) NULL',
  },
};

function createTableSql(table: string, cols: Record<string, string>): string {
  const lines = Object.entries(cols).map(([name, def]) => `      \`${name}\` ${def}`);
  return `CREATE TABLE IF NOT EXISTS \`${table}\` (
${lines.join(',\n')},
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`;
}

export function mysqlPlatformEnsureStatements(): string[] {
  const stmts: string[] = [];
  for (const [table, cols] of Object.entries(MYSQL_LANDING_COLUMNS)) {
    stmts.push(createTableSql(table, cols));
    for (const [col, def] of Object.entries(cols)) {
      if (col === 'id') continue;
      stmts.push(`ALTER TABLE \`${table}\` ADD COLUMN IF NOT EXISTS \`${col}\` ${def}`);
    }
  }
  return stmts;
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
