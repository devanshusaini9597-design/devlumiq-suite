-- Migration: 0006_tax_and_workflows (MySQL variant)
-- Reference only — NOT required if you deploy via `npx prisma db push`
-- (the documented path in MYSQL_MIGRATION_GUIDE.md).

CREATE TABLE IF NOT EXISTS `HrmsTaxFyRecord` (
  `id`                     VARCHAR(36)  NOT NULL,
  `employeeId`             VARCHAR(36)  NOT NULL,
  `financialYear`          VARCHAR(16)  NOT NULL,
  `grossIncome`            INT          NOT NULL DEFAULT 0,
  `otherIncome`            INT          NOT NULL DEFAULT 0,
  `regime`                 ENUM('OLD','NEW') NOT NULL DEFAULT 'OLD',
  `declarationSubmittedAt` DATETIME(3)  NULL,
  `proofsLockedAt`         DATETIME(3)  NULL,
  `form16Url`              VARCHAR(1024) NULL,
  `form12bbUrl`            VARCHAR(1024) NULL,
  `createdAt`               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`               DATETIME(3) NOT NULL,
  `companyId`               VARCHAR(36) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `HrmsTaxFyRecord_employeeId_financialYear_key` (`employeeId`, `financialYear`),
  KEY `HrmsTaxFyRecord_companyId_idx` (`companyId`),
  KEY `HrmsTaxFyRecord_employeeId_idx` (`employeeId`),
  CONSTRAINT `HrmsTaxFyRecord_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `HrmsTaxFyRecord_employeeId_fkey`
    FOREIGN KEY (`employeeId`) REFERENCES `Employee`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `TaxInvestmentItem` (
  `id`        VARCHAR(36)  NOT NULL,
  `recordId`  VARCHAR(36)  NOT NULL,
  `name`      VARCHAR(255) NOT NULL,
  `section`   ENUM('SEC_80C','SEC_80D','SEC_80E','HRA','NPS','SEC_80CCD1B','SEC_80G') NOT NULL,
  `declared`  INT          NOT NULL DEFAULT 0,
  `verified`  INT          NOT NULL DEFAULT 0,
  `proof`     ENUM('VERIFIED','PENDING','REJECTED','NOT_UPLOADED') NOT NULL DEFAULT 'NOT_UPLOADED',
  `proofUrl`  VARCHAR(1024) NULL,
  `remarks`   TEXT         NULL,
  `createdAt` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3)  NOT NULL,
  `companyId` VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `TaxInvestmentItem_companyId_idx` (`companyId`),
  KEY `TaxInvestmentItem_recordId_idx` (`recordId`),
  CONSTRAINT `TaxInvestmentItem_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `TaxInvestmentItem_recordId_fkey`
    FOREIGN KEY (`recordId`) REFERENCES `HrmsTaxFyRecord`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `TaxDeadline` (
  `id`          VARCHAR(36)  NOT NULL,
  `title`       VARCHAR(255) NOT NULL,
  `date`        DATETIME(3)  NOT NULL,
  `status`      ENUM('UPCOMING','DUE_SOON','OVERDUE','DONE') NOT NULL DEFAULT 'UPCOMING',
  `category`    ENUM('DECLARATION','PROOF','FILING','TDS') NOT NULL,
  `description` TEXT         NULL,
  `createdAt`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`   DATETIME(3)  NOT NULL,
  `companyId`   VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `TaxDeadline_companyId_idx` (`companyId`),
  CONSTRAINT `TaxDeadline_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `HrmsWorkflow` (
  `id`          VARCHAR(36)  NOT NULL,
  `name`        VARCHAR(255) NOT NULL,
  `description` TEXT         NOT NULL,
  `module`      ENUM('LEAVE','PAYROLL','RECRUITMENT','EXPENSES','ATTENDANCE') NOT NULL,
  `status`      ENUM('ACTIVE','PAUSED','DRAFT') NOT NULL DEFAULT 'DRAFT',
  `trigger`     ENUM('MANUAL','AUTO','SCHEDULED') NOT NULL DEFAULT 'MANUAL',
  `steps`       TEXT         NOT NULL,
  `lastRun`     DATETIME(3)  NULL,
  `createdAt`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`   DATETIME(3)  NOT NULL,
  `companyId`   VARCHAR(36)  NOT NULL,
  PRIMARY KEY (`id`),
  KEY `HrmsWorkflow_companyId_idx` (`companyId`),
  KEY `HrmsWorkflow_companyId_module_idx` (`companyId`, `module`),
  CONSTRAINT `HrmsWorkflow_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- `id` columns have no DEFAULT — Prisma's @default(uuid()) generates the
-- UUID in the application layer, same as the other MySQL reference files.
