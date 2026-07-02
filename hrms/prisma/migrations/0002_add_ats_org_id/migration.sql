-- Migration: 0002_add_ats_org_id
-- Adds atsOrgId to Company for ATS→HRMS hired-candidate sync.
-- Run: npx prisma migrate deploy

ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "atsOrgId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Company_atsOrgId_key" ON "Company"("atsOrgId");
