-- Additive only — never drops buyer data
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "billingMode" TEXT NOT NULL DEFAULT 'SELF_HOSTED';

-- Grandfather all existing tenants to full entitlements (safe for Codester buyers)
UPDATE "Company" SET
  "billingMode" = 'SELF_HOSTED',
  "plan" = 'ENTERPRISE',
  "maxEmployees" = CASE WHEN "maxEmployees" < 9999 THEN 9999 ELSE "maxEmployees" END,
  "maxHrAdmins" = CASE WHEN COALESCE("maxHrAdmins", 0) < 100 THEN 100 ELSE "maxHrAdmins" END,
  "maxStorageMb" = CASE WHEN COALESCE("maxStorageMb", 0) < 1048576 THEN 1048576 ELSE "maxStorageMb" END,
  "subscriptionStatus" = 'ACTIVE',
  "gracePeriodEndsAt" = NULL
WHERE "billingMode" IS NULL OR "billingMode" = '' OR "billingMode" = 'SELF_HOSTED' OR "billingMode" != 'SAAS';
