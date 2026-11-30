-- AdNU Trade: prevent duplicate product listing submissions.
-- Applied to production TiDB on November 30, 2026.

ALTER TABLE `products`
  ADD COLUMN `submission_key` VARCHAR(36) NULL;

ALTER TABLE `products`
  ADD UNIQUE INDEX `products_seller_id_submission_key_key`
    (`seller_id`, `submission_key`);
