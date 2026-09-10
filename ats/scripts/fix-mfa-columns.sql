-- ATS production schema drift fix (workspace signup failing on User.mfaEnabled)
-- Run in Neon SQL Editor for the ATS database, then retry /register.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaSecret" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaBackupCodes" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaVerifiedAt" TIMESTAMP(3);

-- Prefer full sync when possible (from ats/ with production DATABASE_URL set):
--   npx prisma db push --schema prisma/schema.prisma
