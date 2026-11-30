
const {
  createProductIdempotently,
} = require('../utils/idempotency');

describe('Product listing idempotency', () => {
  const sellerId = 'seller-1';
  const submissionKey = '550e8400-e29b-41d4-a716-446655440000';

  it('returns the existing listing without creating another one', async () => {
    const existingProduct = { id: 'product-1' };

    const prisma = {
      product: {
        findUnique: jest.fn().mockResolvedValue(existingProduct),
      },
    };

    const create = jest.fn();

    const result = await createProductIdempotently({
      prisma,
      sellerId,
      submissionKey,
      create,
    });

    expect(result).toEqual({
      product: existingProduct,
      created: false,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a listing for a new submission key', async () => {
    const newProduct = { id: 'product-2' };

    const prisma = {
      product: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };

    const create = jest.fn().mockResolvedValue(newProduct);

    const result = await createProductIdempotently({
      prisma,
      sellerId,
      submissionKey,
      create,
    });

    expect(result).toEqual({
      product: newProduct,
      created: true,
    });
  });

  it('returns the winning listing when concurrent requests collide', async () => {
    const winningProduct = { id: 'product-winner' };
    let lookupCount = 0;
    let createdProduct = null;

    const prisma = {
      product: {
        findUnique: jest.fn().mockImplementation(async () => {
          lookupCount++;
          return lookupCount <= 2 ? null : winningProduct;
        }),
      },
    };

    const create = jest.fn().mockImplementation(async () => {
      if (createdProduct) {
        const error = new Error('Unique constraint violation');
        error.code = 'P2002';
        throw error;
      }

      createdProduct = winningProduct;
      return winningProduct;
    });

    const results = await Promise.all([
      createProductIdempotently({
        prisma,
        sellerId,
        submissionKey,
        create,
      }),
      createProductIdempotently({
        prisma,
        sellerId,
        submissionKey,
        create,
      }),
    ]);

    expect(results.filter((result) => result.created)).toHaveLength(1);
    expect(results.filter((result) => !result.created)).toHaveLength(1);
    expect(results.every(
      (result) => result.product.id === winningProduct.id
    )).toBe(true);
  });

  it('rethrows unrelated database errors', async () => {
    const databaseError = new Error('Database unavailable');

    const prisma = {
      product: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };

    const create = jest.fn().mockRejectedValue(databaseError);

    await expect(
      createProductIdempotently({
        prisma,
        sellerId,
        submissionKey,
        create,
      })
    ).rejects.toBe(databaseError);
  });

  it('rethrows a unique constraint error when no matching listing exists', async () => {
    const duplicateError = new Error('Unique constraint violation');
    duplicateError.code = 'P2002';

    const prisma = {
      product: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };

    const create = jest.fn().mockRejectedValue(duplicateError);

    await expect(
      createProductIdempotently({
        prisma,
        sellerId,
        submissionKey,
        create,
      })
    ).rejects.toBe(duplicateError);
  });
});
