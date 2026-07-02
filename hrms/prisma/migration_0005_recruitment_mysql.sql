-- Migration: 0005_recruitment (MySQL variant)
-- Adds tenant-isolated JobRequisition, Candidate, and Interview tables.
-- Reference only — NOT required if you deploy via `npx prisma db push`
-- (the documented path in MYSQL_MIGRATION_GUIDE.md).
--
-- Replaces the old flat-file recruitment store, which had no tenant
-- scoping at all. Every table here carries a companyId foreign key.

CREATE TABLE IF NOT EXISTS `JobRequisition` (
  `id`                VARCHAR(36)  NOT NULL,
  `title`             VARCHAR(255) NOT NULL,
  `code`              VARCHAR(64)  NOT NULL,
  `departmentId`      VARCHAR(36)  NULL,
  `departmentName`    VARCHAR(255) NOT NULL,
  `designationId`     VARCHAR(36)  NULL,
  `designationTitle`  VARCHAR(255) NULL,
  `hiringManagerId`   VARCHAR(36)  NULL,
  `hiringManagerName` VARCHAR(255) NULL,
  `recruiterId`       VARCHAR(36)  NULL,
  `recruiterName`     VARCHAR(255) NULL,
  `location`          VARCHAR(255) NOT NULL,
  `employmentType`    VARCHAR(32)  NOT NULL,
  `experienceMin`     INT          NOT NULL,
  `experienceMax`     INT          NOT NULL,
  `salaryMin`         INT          NOT NULL,
  `salaryMax`         INT          NOT NULL,
  `vacancies`         INT          NOT NULL DEFAULT 1,
  `filled`            INT          NOT NULL DEFAULT 0,
  `status`            ENUM('DRAFT','OPEN','ON_HOLD','FILLED','CLOSED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `priority`          ENUM('LOW','MEDIUM','HIGH','URGENT') NOT NULL DEFAULT 'MEDIUM',
  `description`       TEXT         NOT NULL,
  `skills`            TEXT         NOT NULL,
  `postedDate`        DATETIME(3)  NOT NULL,
  `targetCloseDate`   DATETIME(3)  NULL,
  `closedDate`        DATETIME(3)  NULL,
  `createdAt`         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`         DATETIME(3)  NOT NULL,
  `companyId`         VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `JobRequisition_code_companyId_key` (`code`, `companyId`),
  KEY `JobRequisition_companyId_idx` (`companyId`),
  KEY `JobRequisition_companyId_status_idx` (`companyId`, `status`),
  CONSTRAINT `JobRequisition_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Candidate` (
  `id`                 VARCHAR(36)  NOT NULL,
  `requisitionId`      VARCHAR(36)  NOT NULL,
  `firstName`          VARCHAR(255) NOT NULL,
  `lastName`           VARCHAR(255) NOT NULL,
  `email`              VARCHAR(255) NOT NULL,
  `phone`              VARCHAR(32)  NOT NULL,
  `location`           VARCHAR(255) NOT NULL,
  `currentCompany`     VARCHAR(255) NULL,
  `currentDesignation` VARCHAR(255) NULL,
  `experienceYears`    INT          NOT NULL DEFAULT 0,
  `expectedSalary`     INT          NULL,
  `noticePeriodDays`   INT          NULL,
  `source`             ENUM('REFERRAL','JOB_BOARD','LINKEDIN','AGENCY','CAREER_SITE','WALK_IN','OTHER') NOT NULL DEFAULT 'CAREER_SITE',
  `resumeUrl`          VARCHAR(1024) NULL,
  `linkedinUrl`        VARCHAR(1024) NULL,
  `skills`             TEXT         NOT NULL,
  `stage`              ENUM('APPLIED','SCREENING','INTERVIEW','OFFER','HIRED','REJECTED','WITHDRAWN') NOT NULL DEFAULT 'APPLIED',
  `rating`             INT          NULL,
  `appliedDate`        DATETIME(3)  NOT NULL,
  `ownerId`            VARCHAR(36)  NULL,
  `ownerName`          VARCHAR(255) NULL,
  `notes`              TEXT         NULL,
  `rejectionReason`    TEXT         NULL,
  `createdAt`          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`          DATETIME(3)  NOT NULL,
  `companyId`          VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `Candidate_companyId_idx` (`companyId`),
  KEY `Candidate_companyId_stage_idx` (`companyId`, `stage`),
  KEY `Candidate_requisitionId_idx` (`requisitionId`),
  KEY `Candidate_companyId_email_idx` (`companyId`, `email`),
  CONSTRAINT `Candidate_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Candidate_requisitionId_fkey`
    FOREIGN KEY (`requisitionId`) REFERENCES `JobRequisition`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Interview` (
  `id`               VARCHAR(36)  NOT NULL,
  `candidateId`      VARCHAR(36)  NOT NULL,
  `requisitionId`    VARCHAR(36)  NOT NULL,
  `round`            ENUM('PHONE_SCREEN','TECHNICAL','BEHAVIORAL','PANEL','MANAGER','HR_FINAL') NOT NULL,
  `scheduledAt`      DATETIME(3)  NOT NULL,
  `durationMinutes`  INT          NOT NULL DEFAULT 60,
  `mode`             ENUM('ONSITE','VIDEO','PHONE') NOT NULL,
  `location`         VARCHAR(1024) NULL,
  `interviewerIds`   TEXT         NOT NULL,
  `interviewerNames` TEXT         NOT NULL,
  `status`           ENUM('SCHEDULED','COMPLETED','CANCELLED','RESCHEDULED','NO_SHOW') NOT NULL DEFAULT 'SCHEDULED',
  `recommendation`   ENUM('STRONG_HIRE','HIRE','NO_HIRE','STRONG_NO_HIRE','PENDING') NOT NULL DEFAULT 'PENDING',
  `rating`           INT          NULL,
  `feedback`         TEXT         NULL,
  `strengths`        TEXT         NULL,
  `weaknesses`       TEXT         NULL,
  `createdAt`        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`        DATETIME(3)  NOT NULL,
  `companyId`        VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `Interview_companyId_idx` (`companyId`),
  KEY `Interview_candidateId_idx` (`candidateId`),
  KEY `Interview_requisitionId_idx` (`requisitionId`),
  KEY `Interview_companyId_status_idx` (`companyId`, `status`),
  CONSTRAINT `Interview_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Interview_candidateId_fkey`
    FOREIGN KEY (`candidateId`) REFERENCES `Candidate`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Interview_requisitionId_fkey`
    FOREIGN KEY (`requisitionId`) REFERENCES `JobRequisition`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- `id` columns have no DEFAULT — Prisma's @default(uuid()) generates the
-- UUID in the application layer, same as migration_0003_billing_mysql.sql.
