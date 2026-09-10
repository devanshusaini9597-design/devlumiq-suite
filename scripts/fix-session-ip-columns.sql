-- Platform session inventory + IP allowlist (MySQL-compatible)
CREATE TABLE IF NOT EXISTS PlatformUserSession (
  id VARCHAR(191) NOT NULL,
  userId VARCHAR(191) NOT NULL,
  ipAddress VARCHAR(191) NULL,
  userAgent TEXT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  lastSeenAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expiresAt DATETIME(3) NOT NULL,
  revokedAt DATETIME(3) NULL,
  PRIMARY KEY (id),
  INDEX PlatformUserSession_userId_idx (userId),
  INDEX PlatformUserSession_expiresAt_idx (expiresAt),
  INDEX PlatformUserSession_revokedAt_idx (revokedAt),
  CONSTRAINT PlatformUserSession_userId_fkey FOREIGN KEY (userId) REFERENCES PlatformUser(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS PlatformIpAllowlist (
  id VARCHAR(191) NOT NULL,
  platformTenantId VARCHAR(191) NOT NULL,
  cidr VARCHAR(191) NOT NULL,
  label VARCHAR(191) NULL,
  createdBy VARCHAR(191) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE INDEX PlatformIpAllowlist_platformTenantId_cidr_key (platformTenantId, cidr),
  INDEX PlatformIpAllowlist_platformTenantId_idx (platformTenantId),
  CONSTRAINT PlatformIpAllowlist_platformTenantId_fkey FOREIGN KEY (platformTenantId) REFERENCES PlatformTenant(id) ON DELETE CASCADE ON UPDATE CASCADE
);
