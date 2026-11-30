const PRODUCT_INCLUDE = {
  seller: {
    select: { id: true, fullName: true, role: true },
  },
};

const findSubmittedProduct = (prisma, sellerId, submissionKey) =>
  prisma.product.findUnique({
    where: {
      sellerId_submissionKey: {
        sellerId,
        submissionKey,
      },
    },
    include: PRODUCT_INCLUDE,
  });

async function createProductIdempotently({
  prisma,
  sellerId,
  submissionKey,
  create,
}) {
  const existing = await findSubmittedProduct(
    prisma,
    sellerId,
    submissionKey
  );

  if (existing) {
    return { product: existing, created: false };
  }

  try {
    const product = await create();
    return { product, created: true };
  } catch (error) {
    if (error?.code !== 'P2002') {
      throw error;
    }

    // Another concurrent request may have committed this submission first.
    const duplicate = await findSubmittedProduct(
      prisma,
      sellerId,
      submissionKey
    );

    if (!duplicate) {
      throw error;
    }

    return { product: duplicate, created: false };
  }
}

module.exports = { createProductIdempotently };
