-- Add immutable approval-time price and automatic listing-fee tier snapshots.
ALTER TABLE `products`
  ADD COLUMN `approved_price` DECIMAL(10, 2) NULL,
  ADD COLUMN `listing_fee_tier` INT NULL;

-- Preserve already-approved/paid listings by locking their current selling price.
-- Their historical negotiated or paid fee amounts are not changed.
UPDATE `products`
SET `approved_price` = `price`
WHERE `status` IN ('awaiting_payment', 'payment_submitted', 'approved', 'paused', 'reserved', 'sold')
  AND `approved_price` IS NULL;

-- Move only unfinished fee negotiations back to the admin review queue.
-- Their unaccepted offers are marked rejected so they cannot be mistaken for final fees.
UPDATE `listing_fees` AS fee
INNER JOIN `products` AS product ON product.`id` = fee.`product_id`
SET fee.`status` = 'rejected'
WHERE product.`status` IN ('fee_proposed', 'negotiating')
  AND fee.`status` IN ('pending', 'countered');

UPDATE `products`
SET `status` = 'pending_review'
WHERE `status` IN ('fee_proposed', 'negotiating');
