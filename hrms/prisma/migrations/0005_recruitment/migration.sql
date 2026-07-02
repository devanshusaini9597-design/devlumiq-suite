-- Migration: 0005_recruitment
-- Adds tenant-isolated JobRequisition, Candidate, and Interview tables.
--
-- IMPORTANT — this replaces the old flat-file store in
-- hrms-recruitment-store.ts (a single shared JSON file with NO companyId
-- column on any record). That store leaked every tenant's requisitions,
-- candidates, and interview data to every other tenant on the same
-- installation. After this migration, every recruitment row is scoped
-- to a companyId with an enforced foreign key and indexed lookups.
--
-- Run: npx prisma migrate deploy

DO $$ BEGIN
  CREATE TYPE "RequisitionStatus" AS ENUM ('DRAFT', 'OPEN', 'ON_HOLD', 'FILLED', 'CLOSED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "RequisitionPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "CandidateStage" AS ENUM ('APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED', 'WITHDRAWN');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "CandidateSource" AS ENUM ('REFERRAL', 'JOB_BOARD', 'LINKEDIN', 'AGENCY', 'CAREER_SITE', 'WALK_IN', 'OTHER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "InterviewRound" AS ENUM ('PHONE_SCREEN', 'TECHNICAL', 'BEHAVIORAL', 'PANEL', 'MANAGER', 'HR_FINAL');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "InterviewStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "InterviewMode" AS ENUM ('ONSITE', 'VIDEO', 'PHONE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "InterviewRecommendation" AS ENUM ('STRONG_HIRE', 'HIRE', 'NO_HIRE', 'STRONG_NO_HIRE', 'PENDING');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "JobRequisition" (
  "id"                TEXT                  NOT NULL DEFAULT gen_random_uuid()::text,
  "title"             TEXT                  NOT NULL,
  "code"              TEXT                  NOT NULL,
  "departmentId"      TEXT,
  "departmentName"    TEXT                  NOT NULL,
  "designationId"     TEXT,
  "designationTitle"  TEXT,
  "hiringManagerId"   TEXT,
  "hiringManagerName" TEXT,
  "recruiterId"       TEXT,
  "recruiterName"     TEXT,
  "location"          TEXT                  NOT NULL,
  "employmentType"    TEXT                  NOT NULL,
  "experienceMin"     INTEGER               NOT NULL,
  "experienceMax"     INTEGER               NOT NULL,
  "salaryMin"         INTEGER               NOT NULL,
  "salaryMax"         INTEGER               NOT NULL,
  "vacancies"         INTEGER               NOT NULL DEFAULT 1,
  "filled"            INTEGER               NOT NULL DEFAULT 0,
  "status"            "RequisitionStatus"   NOT NULL DEFAULT 'DRAFT',
  "priority"          "RequisitionPriority" NOT NULL DEFAULT 'MEDIUM',
  "description"       TEXT                  NOT NULL,
  "skills"            TEXT                  NOT NULL,
  "postedDate"        TIMESTAMP(3)          NOT NULL,
  "targetCloseDate"   TIMESTAMP(3),
  "closedDate"        TIMESTAMP(3),
  "createdAt"         TIMESTAMP(3)          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"         TIMESTAMP(3)          NOT NULL,
  "companyId"         TEXT                  NOT NULL,
  CONSTRAINT "JobRequisition_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "JobRequisition_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobRequisition_code_companyId_key" ON "JobRequisition"("code", "companyId");
CREATE INDEX IF NOT EXISTS "JobRequisition_companyId_idx" ON "JobRequisition"("companyId");
CREATE INDEX IF NOT EXISTS "JobRequisition_companyId_status_idx" ON "JobRequisition"("companyId", "status");

CREATE TABLE IF NOT EXISTS "Candidate" (
  "id"                 TEXT              NOT NULL DEFAULT gen_random_uuid()::text,
  "requisitionId"      TEXT              NOT NULL,
  "firstName"          TEXT              NOT NULL,
  "lastName"           TEXT              NOT NULL,
  "email"              TEXT              NOT NULL,
  "phone"              TEXT              NOT NULL,
  "location"           TEXT              NOT NULL,
  "currentCompany"     TEXT,
  "currentDesignation" TEXT,
  "experienceYears"    INTEGER           NOT NULL DEFAULT 0,
  "expectedSalary"     INTEGER,
  "noticePeriodDays"   INTEGER,
  "source"             "CandidateSource" NOT NULL DEFAULT 'CAREER_SITE',
  "resumeUrl"          TEXT,
  "linkedinUrl"        TEXT,
  "skills"             TEXT              NOT NULL,
  "stage"              "CandidateStage"  NOT NULL DEFAULT 'APPLIED',
  "rating"             INTEGER,
  "appliedDate"        TIMESTAMP(3)      NOT NULL,
  "ownerId"            TEXT,
  "ownerName"          TEXT,
  "notes"              TEXT,
  "rejectionReason"    TEXT,
  "createdAt"          TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"          TIMESTAMP(3)      NOT NULL,
  "companyId"          TEXT              NOT NULL,
  CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Candidate_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Candidate_requisitionId_fkey"
    FOREIGN KEY ("requisitionId") REFERENCES "JobRequisition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Candidate_companyId_idx" ON "Candidate"("companyId");
CREATE INDEX IF NOT EXISTS "Candidate_companyId_stage_idx" ON "Candidate"("companyId", "stage");
CREATE INDEX IF NOT EXISTS "Candidate_requisitionId_idx" ON "Candidate"("requisitionId");
CREATE INDEX IF NOT EXISTS "Candidate_companyId_email_idx" ON "Candidate"("companyId", "email");

CREATE TABLE IF NOT EXISTS "Interview" (
  "id"               TEXT                      NOT NULL DEFAULT gen_random_uuid()::text,
  "candidateId"      TEXT                      NOT NULL,
  "requisitionId"    TEXT                      NOT NULL,
  "round"            "InterviewRound"          NOT NULL,
  "scheduledAt"      TIMESTAMP(3)              NOT NULL,
  "durationMinutes"  INTEGER                   NOT NULL DEFAULT 60,
  "mode"             "InterviewMode"           NOT NULL,
  "location"         TEXT,
  "interviewerIds"   TEXT                      NOT NULL,
  "interviewerNames" TEXT                      NOT NULL,
  "status"           "InterviewStatus"         NOT NULL DEFAULT 'SCHEDULED',
  "recommendation"   "InterviewRecommendation" NOT NULL DEFAULT 'PENDING',
  "rating"           INTEGER,
  "feedback"         TEXT,
  "strengths"        TEXT,
  "weaknesses"       TEXT,
  "createdAt"        TIMESTAMP(3)              NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3)              NOT NULL,
  "companyId"        TEXT                      NOT NULL,
  CONSTRAINT "Interview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Interview_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Interview_candidateId_fkey"
    FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Interview_requisitionId_fkey"
    FOREIGN KEY ("requisitionId") REFERENCES "JobRequisition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Interview_companyId_idx" ON "Interview"("companyId");
CREATE INDEX IF NOT EXISTS "Interview_candidateId_idx" ON "Interview"("candidateId");
CREATE INDEX IF NOT EXISTS "Interview_requisitionId_idx" ON "Interview"("requisitionId");
CREATE INDEX IF NOT EXISTS "Interview_companyId_status_idx" ON "Interview"("companyId", "status");
