-- SSO cross-app tokens table
-- Allows ATS users to get a short-lived token that logs them into HRMS (and vice-versa)
-- without re-entering credentials.

CREATE TABLE IF NOT EXISTS "SsoToken" (
  "id"          TEXT        NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "token"       TEXT        NOT NULL UNIQUE,
  "userId"      TEXT        NOT NULL,
  "email"       TEXT        NOT NULL,
  "targetApp"   TEXT        NOT NULL,  -- 'hrms' | 'ats'
  "expiresAt"   TIMESTAMP   NOT NULL,
  "usedAt"      TIMESTAMP,
  "createdAt"   TIMESTAMP   NOT NULL DEFAULT NOW(),
  CONSTRAINT "SsoToken_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "SsoToken_token_idx" ON "SsoToken"("token");
CREATE INDEX IF NOT EXISTS "SsoToken_userId_idx" ON "SsoToken"("userId");

-- Auto-cleanup: tokens older than 10 minutes are treated as expired in app logic.
-- No DB job needed — app checks expiresAt on every use.
