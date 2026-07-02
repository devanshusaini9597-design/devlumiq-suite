-- SSO cross-app tokens table (HRMS side)
-- Stores tokens issued by HRMS so ATS can validate them, and vice-versa.

CREATE TABLE IF NOT EXISTS "SsoToken" (
  "id"        TEXT      NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "token"     TEXT      NOT NULL UNIQUE,
  "userId"    TEXT      NOT NULL,
  "email"     TEXT      NOT NULL,
  "targetApp" TEXT      NOT NULL,  -- 'ats' | 'hrms'
  "expiresAt" TIMESTAMP NOT NULL,
  "usedAt"    TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT "SsoToken_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "AuthUser"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "SsoToken_token_idx" ON "SsoToken"("token");
CREATE INDEX IF NOT EXISTS "SsoToken_userId_idx" ON "SsoToken"("userId");
