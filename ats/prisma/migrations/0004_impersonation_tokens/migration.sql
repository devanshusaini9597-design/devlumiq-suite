-- Impersonation tokens table.
-- Backs the Super Admin "impersonate tenant" feature. Previously the
-- impersonate route generated a token in a custom base64.HMAC format
-- with no consumer endpoint at all (/api/auth/impersonate did not
-- exist) and no single-use tracking — this table plus the route at
-- src/app/api/auth/impersonate/route.ts fix both gaps.

CREATE TABLE IF NOT EXISTS "ImpersonationToken" (
  "id"                TEXT      NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "token"             TEXT      NOT NULL UNIQUE,
  "targetUserId"      TEXT      NOT NULL,
  "initiatedByUserId" TEXT      NOT NULL,
  "organizationId"    TEXT      NOT NULL,
  "expiresAt"         TIMESTAMP NOT NULL,
  "usedAt"            TIMESTAMP,
  "createdAt"         TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT "ImpersonationToken_targetUserId_fkey"
    FOREIGN KEY ("targetUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ImpersonationToken_initiatedByUserId_fkey"
    FOREIGN KEY ("initiatedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "ImpersonationToken_token_idx" ON "ImpersonationToken"("token");
CREATE INDEX IF NOT EXISTS "ImpersonationToken_targetUserId_idx" ON "ImpersonationToken"("targetUserId");
CREATE INDEX IF NOT EXISTS "ImpersonationToken_initiatedByUserId_idx" ON "ImpersonationToken"("initiatedByUserId");
