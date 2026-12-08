ALTER TABLE `users`
  ADD COLUMN `total_listings_created` INT NOT NULL DEFAULT 0;

UPDATE `users` u
SET `total_listings_created` = (
  SELECT COUNT(*)
  FROM `products` p
  WHERE p.`seller_id` = u.`id`
);
