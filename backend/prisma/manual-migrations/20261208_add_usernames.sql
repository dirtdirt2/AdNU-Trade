ALTER TABLE `users`
  ADD COLUMN `username` VARCHAR(191) NULL;

UPDATE `users`
SET `username` = LOWER(SUBSTRING_INDEX(`email`, '@', 1));

ALTER TABLE `users`
  MODIFY COLUMN `username` VARCHAR(191) NOT NULL,
  ADD UNIQUE INDEX `users_username_key` (`username`);