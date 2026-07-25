-- SaaS hardening: plan limits, dunning grace, usage metering
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "maxHrAdmins" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "storageUsedMb" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "maxStorageMb" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "gracePeriodEndsAt" TIMESTAMP(3);

ALTER TABLE "HRMSSubscription" ADD COLUMN IF NOT EXISTS "gracePeriodEndsAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "UsageMeter" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "periodKey" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UsageMeter_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UsageMeter_companyId_metric_periodKey_key" ON "UsageMeter"("companyId", "metric", "periodKey");
CREATE INDEX IF NOT EXISTS "UsageMeter_companyId_idx" ON "UsageMeter"("companyId");
CREATE INDEX IF NOT EXISTS "UsageMeter_periodKey_idx" ON "UsageMeter"("periodKey");

DO $$ BEGIN
  ALTER TABLE "UsageMeter" ADD CONSTRAINT "UsageMeter_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
