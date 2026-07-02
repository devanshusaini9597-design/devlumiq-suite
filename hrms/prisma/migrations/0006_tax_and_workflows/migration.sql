-- Migration: 0006_tax_and_workflows
-- Adds tenant-isolated tax declaration tables (HrmsTaxFyRecord,
-- TaxInvestmentItem, TaxDeadline) and HrmsWorkflow.
--
-- IMPORTANT — this replaces two flat-file stores:
--   1. hrms-tax-store.ts: a single shared JSON file holding every
--      tenant's employee tax declarations and investment proofs
--      (financial PII) in one place, plus a fully global deadlines
--      list with no per-company partition at all.
--   2. settings/workflows/route.ts: a single shared JSON file with
--      zero companyId on any record, where any tenant's HR_ADMIN
--      could edit or delete any other tenant's workflow definitions.
--
-- Run: npx prisma migrate deploy

DO $$ BEGIN
  CREATE TYPE "TaxRegimeType" AS ENUM ('OLD', 'NEW');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "TaxInvestmentSection" AS ENUM ('SEC_80C', 'SEC_80D', 'SEC_80E', 'HRA', 'NPS', 'SEC_80CCD1B', 'SEC_80G');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "TaxProofStatus" AS ENUM ('VERIFIED', 'PENDING', 'REJECTED', 'NOT_UPLOADED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "TaxDeadlineCategory" AS ENUM ('DECLARATION', 'PROOF', 'FILING', 'TDS');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "TaxDeadlineStatus" AS ENUM ('UPCOMING', 'DUE_SOON', 'OVERDUE', 'DONE');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "WorkflowModule" AS ENUM ('LEAVE', 'PAYROLL', 'RECRUITMENT', 'EXPENSES', 'ATTENDANCE');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "WorkflowStatus" AS ENUM ('ACTIVE', 'PAUSED', 'DRAFT');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "WorkflowTrigger" AS ENUM ('MANUAL', 'AUTO', 'SCHEDULED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "HrmsTaxFyRecord" (
  "id"                     TEXT            NOT NULL DEFAULT gen_random_uuid()::text,
  "employeeId"             TEXT            NOT NULL,
  "financialYear"          TEXT            NOT NULL,
  "grossIncome"            INTEGER         NOT NULL DEFAULT 0,
  "otherIncome"            INTEGER         NOT NULL DEFAULT 0,
  "regime"                 "TaxRegimeType" NOT NULL DEFAULT 'OLD',
  "declarationSubmittedAt" TIMESTAMP(3),
  "proofsLockedAt"         TIMESTAMP(3),
  "form16Url"              TEXT,
  "form12bbUrl"            TEXT,
  "createdAt"              TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"              TIMESTAMP(3)    NOT NULL,
  "companyId"              TEXT            NOT NULL,
  CONSTRAINT "HrmsTaxFyRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HrmsTaxFyRecord_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "HrmsTaxFyRecord_employeeId_fkey"
    FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "HrmsTaxFyRecord_employeeId_financialYear_key" ON "HrmsTaxFyRecord"("employeeId", "financialYear");
CREATE INDEX IF NOT EXISTS "HrmsTaxFyRecord_companyId_idx" ON "HrmsTaxFyRecord"("companyId");
CREATE INDEX IF NOT EXISTS "HrmsTaxFyRecord_employeeId_idx" ON "HrmsTaxFyRecord"("employeeId");

CREATE TABLE IF NOT EXISTS "TaxInvestmentItem" (
  "id"        TEXT                   NOT NULL DEFAULT gen_random_uuid()::text,
  "recordId"  TEXT                   NOT NULL,
  "name"      TEXT                   NOT NULL,
  "section"   "TaxInvestmentSection" NOT NULL,
  "declared"  INTEGER                NOT NULL DEFAULT 0,
  "verified"  INTEGER                NOT NULL DEFAULT 0,
  "proof"     "TaxProofStatus"       NOT NULL DEFAULT 'NOT_UPLOADED',
  "proofUrl"  TEXT,
  "remarks"   TEXT,
  "createdAt" TIMESTAMP(3)           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3)           NOT NULL,
  "companyId" TEXT                   NOT NULL,
  CONSTRAINT "TaxInvestmentItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TaxInvestmentItem_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TaxInvestmentItem_recordId_fkey"
    FOREIGN KEY ("recordId") REFERENCES "HrmsTaxFyRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TaxInvestmentItem_companyId_idx" ON "TaxInvestmentItem"("companyId");
CREATE INDEX IF NOT EXISTS "TaxInvestmentItem_recordId_idx" ON "TaxInvestmentItem"("recordId");

CREATE TABLE IF NOT EXISTS "TaxDeadline" (
  "id"          TEXT                   NOT NULL DEFAULT gen_random_uuid()::text,
  "title"       TEXT                   NOT NULL,
  "date"        TIMESTAMP(3)           NOT NULL,
  "status"      "TaxDeadlineStatus"    NOT NULL DEFAULT 'UPCOMING',
  "category"    "TaxDeadlineCategory"  NOT NULL,
  "description" TEXT,
  "createdAt"   TIMESTAMP(3)           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3)           NOT NULL,
  "companyId"   TEXT                   NOT NULL,
  CONSTRAINT "TaxDeadline_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TaxDeadline_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TaxDeadline_companyId_idx" ON "TaxDeadline"("companyId");

CREATE TABLE IF NOT EXISTS "HrmsWorkflow" (
  "id"          TEXT               NOT NULL DEFAULT gen_random_uuid()::text,
  "name"        TEXT               NOT NULL,
  "description" TEXT               NOT NULL,
  "module"      "WorkflowModule"   NOT NULL,
  "status"      "WorkflowStatus"   NOT NULL DEFAULT 'DRAFT',
  "trigger"     "WorkflowTrigger"  NOT NULL DEFAULT 'MANUAL',
  "steps"       TEXT               NOT NULL,
  "lastRun"     TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3)       NOT NULL,
  "companyId"   TEXT               NOT NULL,
  CONSTRAINT "HrmsWorkflow_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HrmsWorkflow_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "HrmsWorkflow_companyId_idx" ON "HrmsWorkflow"("companyId");
CREATE INDEX IF NOT EXISTS "HrmsWorkflow_companyId_module_idx" ON "HrmsWorkflow"("companyId", "module");
