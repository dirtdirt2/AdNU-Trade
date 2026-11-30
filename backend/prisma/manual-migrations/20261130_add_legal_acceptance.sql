ALTER TABLE `users`
  ADD COLUMN `terms_version` VARCHAR(32) NULL,
  ADD COLUMN `terms_accepted_at` DATETIME(3) NULL,
  ADD COLUMN `privacy_notice_version` VARCHAR(32) NULL,
  ADD COLUMN `privacy_notice_acknowledged_at` DATETIME(3) NULL;

ALTER TABLE `users`
  ADD COLUMN `affiliation_consent_version` VARCHAR(32) NULL,
  ADD COLUMN `affiliation_consent_at` DATETIME(3) NULL;
