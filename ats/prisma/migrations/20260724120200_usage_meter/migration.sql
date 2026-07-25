-- ATS usage metering for AI / SMS / API
CREATE TABLE IF NOT EXISTS "UsageMeter" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "periodKey" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsageMeter_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UsageMeter_organizationId_metric_periodKey_key" ON "UsageMeter"("organizationId", "metric", "periodKey");
CREATE INDEX IF NOT EXISTS "UsageMeter_organizationId_idx" ON "UsageMeter"("organizationId");
CREATE INDEX IF NOT EXISTS "UsageMeter_periodKey_idx" ON "UsageMeter"("periodKey");

ALTER TABLE "UsageMeter" DROP CONSTRAINT IF EXISTS "UsageMeter_organizationId_fkey";
ALTER TABLE "UsageMeter" ADD CONSTRAINT "UsageMeter_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
