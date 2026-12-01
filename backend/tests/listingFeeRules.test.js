const { LISTING_FEE_TIERS, getListingFeeForPrice } = require('../utils/listingFeeRules');

describe('automatic listing-fee tiers', () => {
  it.each([
    [1, 1, 3],
    [49, 1, 3],
    [50, 2, 5],
    [199, 2, 5],
    [200, 3, 8],
    [999, 3, 8],
    [1000, 4, 15],
    [99999999, 4, 15],
  ])('assigns price ₱%s to tier %s with a ₱%s fee', (price, tier, fee) => {
    expect(getListingFeeForPrice(price)).toMatchObject({ tier, fee });
  });

  it.each([0, -1, 49.5, 199.99, 100000000, NaN, Infinity])(
    'rejects invalid product price %s',
    (price) => {
      expect(() => getListingFeeForPrice(price)).toThrow(/whole number/i);
    }
  );

  it('defines exactly four non-overlapping tiers', () => {
    expect(LISTING_FEE_TIERS).toHaveLength(4);
    expect(LISTING_FEE_TIERS.map(({ fee }) => fee)).toEqual([3, 5, 8, 15]);
  });
});
