-- Migration: 0003_hrms_billing
-- Adds HRMSSubscription table + enums for Stripe billing in HRMS.
-- Run: npx prisma migrate deploy

-- NOTE: PostgreSQL's CREATE TYPE does not support IF NOT EXISTS (no version
-- ships this clause as of PG 18; it is still an open proposal on
-- pgsql-hackers). The DO block below is the standard idempotent workaround.
DO $$ BEGIN
  CREATE TYPE "HRMSPlan" AS ENUM ('FREE', 'STARTER', 'PRO', 'ENTERPRISE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "HRMSSubStatus" AS ENUM ('ACTIVE', 'PAST_DUE', 'CANCELED', 'TRIALING');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "HRMSSubscription" (
  "id"                TEXT          NOT NULL DEFAULT gen_random_uuid()::text,
  "companyId"         TEXT          NOT NULL,
  "stripeCustomerId"  TEXT,
  "stripeSubId"       TEXT,
  "plan"              "HRMSPlan"    NOT NULL DEFAULT 'FREE',
  "status"            "HRMSSubStatus" NOT NULL DEFAULT 'ACTIVE',
  "currentPeriodEnd"  TIMESTAMP(3),
  "cancelAtPeriodEnd" BOOLEAN       NOT NULL DEFAULT false,
  "seats"             INTEGER       NOT NULL DEFAULT 10,
  "createdAt"         TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"         TIMESTAMP(3)  NOT NULL,
  CONSTRAINT "HRMSSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "HRMSSubscription_companyId_key" ON "HRMSSubscription"("companyId");
CREATE UNIQUE INDEX IF NOT EXISTS "HRMSSubscription_stripeCustomerId_key" ON "HRMSSubscription"("stripeCustomerId");
CREATE UNIQUE INDEX IF NOT EXISTS "HRMSSubscription_stripeSubId_key" ON "HRMSSubscription"("stripeSubId");
CREATE INDEX IF NOT EXISTS "HRMSSubscription_companyId_idx" ON "HRMSSubscription"("companyId");

ALTER TABLE "HRMSSubscription"
  ADD CONSTRAINT "HRMSSubscription_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
