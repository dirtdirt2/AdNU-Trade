const LISTING_FEE_TIERS = Object.freeze([
  Object.freeze({ tier: 1, minimumPrice: 1, maximumPrice: 49, fee: 3 }),
  Object.freeze({ tier: 2, minimumPrice: 50, maximumPrice: 199, fee: 5 }),
  Object.freeze({ tier: 3, minimumPrice: 200, maximumPrice: 999, fee: 8 }),
  Object.freeze({ tier: 4, minimumPrice: 1000, maximumPrice: null, fee: 15 }),
]);

function getListingFeeForPrice(price) {
  const numericPrice = Number(price);

  if (
    !Number.isSafeInteger(numericPrice) ||
    numericPrice < 1 ||
    numericPrice > 99999999
  ) {
    const error = new Error('Product price must be a whole number from ₱1 to ₱99,999,999.');
    error.statusCode = 400;
    throw error;
  }

  const matchingTier = LISTING_FEE_TIERS.find(
    (tier) => numericPrice >= tier.minimumPrice &&
      (tier.maximumPrice === null || numericPrice <= tier.maximumPrice)
  );

  // The ranges above are exhaustive for every accepted product price.
  if (!matchingTier) {
    throw new Error('No listing fee tier matches the product price.');
  }

  return {
    tier: matchingTier.tier,
    fee: matchingTier.fee,
    minimumPrice: matchingTier.minimumPrice,
    maximumPrice: matchingTier.maximumPrice,
  };
}

module.exports = {
  LISTING_FEE_TIERS,
  getListingFeeForPrice,
};
