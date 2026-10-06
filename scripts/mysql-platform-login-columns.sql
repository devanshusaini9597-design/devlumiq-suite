-- Run in phpMyAdmin on database: workflowmk_user_landing
-- Fixes Command Center 500 when Prisma expects columns the old table does not have.

ALTER TABLE `PlatformUser`
  ADD COLUMN IF NOT EXISTS `mustChangePassword` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `inviteToken` VARCHAR(191) NULL,
  ADD COLUMN IF NOT EXISTS `inviteTokenExpiry` DATETIME(3) NULL,
  ADD COLUMN IF NOT EXISTS `tokenVersion` INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `lastLoginAt` DATETIME(3) NULL;

ALTER TABLE `PlatformTenant`
  ADD COLUMN IF NOT EXISTS `ownerUserId` VARCHAR(191) NULL;

CREATE TABLE IF NOT EXISTS `PlatformUserSession` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `ipAddress` VARCHAR(191) NULL,
  `userAgent` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expiresAt` DATETIME(3) NOT NULL,
  `revokedAt` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  INDEX `PlatformUserSession_userId_idx` (`userId`),
  INDEX `PlatformUserSession_expiresAt_idx` (`expiresAt`),
  INDEX `PlatformUserSession_revokedAt_idx` (`revokedAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
