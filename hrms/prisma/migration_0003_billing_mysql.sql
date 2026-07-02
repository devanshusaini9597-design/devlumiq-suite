-- Migration: 0003_hrms_billing (MySQL variant)
-- Adds HRMSSubscription table for Stripe billing in HRMS.
-- Reference only — NOT required if you deploy via `npx prisma db push`
-- (the documented path in MYSQL_MIGRATION_GUIDE.md). Only run this file
-- by hand if you specifically need a manual migration on MySQL.
--
-- NOTE: MySQL has no CREATE TYPE ... AS ENUM. Prisma maps Prisma `enum`
-- fields to a MySQL native ENUM(...) column directly on the table, so
-- there are no separate enum-type statements here (unlike the PostgreSQL
-- migration). Backtick-quoted identifiers are used per MySQL convention.

CREATE TABLE IF NOT EXISTS `HRMSSubscription` (
  `id`                VARCHAR(36)   NOT NULL,
  `companyId`         VARCHAR(36)   NOT NULL,
  `stripeCustomerId`  VARCHAR(255)  NULL,
  `stripeSubId`       VARCHAR(255)  NULL,
  `plan`              ENUM('FREE','STARTER','PRO','ENTERPRISE') NOT NULL DEFAULT 'FREE',
  `status`            ENUM('ACTIVE','PAST_DUE','CANCELED','TRIALING') NOT NULL DEFAULT 'ACTIVE',
  `currentPeriodEnd`  DATETIME(3)   NULL,
  `cancelAtPeriodEnd` BOOLEAN       NOT NULL DEFAULT false,
  `seats`             INT           NOT NULL DEFAULT 10,
  `createdAt`         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`         DATETIME(3)   NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `HRMSSubscription_companyId_key` (`companyId`),
  UNIQUE KEY `HRMSSubscription_stripeCustomerId_key` (`stripeCustomerId`),
  UNIQUE KEY `HRMSSubscription_stripeSubId_key` (`stripeSubId`),
  KEY `HRMSSubscription_companyId_idx` (`companyId`),
  CONSTRAINT `HRMSSubscription_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- `id` has no DEFAULT here because MySQL has no built-in gen_random_uuid()
-- equivalent that is consistently usable as a column DEFAULT across patch
-- versions. Prisma's `@default(uuid())` generates the UUID in the
-- application layer (Prisma Client), not in the database, so the
-- application always supplies `id` on INSERT — do not add a DEFAULT
-- UUID() clause here.
