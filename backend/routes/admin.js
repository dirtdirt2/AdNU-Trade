const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { verifyToken } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');
const { getPaymentProofUrl } = require('../utils/cloudinaryProofs');
const { getListingFeeForPrice } = require('../utils/listingFeeRules');

const verifyAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
  next();
};

router.use(verifyToken, verifyAdmin);

const FREE_LISTINGS_SETTING_KEY = 'free_listings_enabled';

const getFreeListingsEnabled = async (client = prisma) => {
  const setting = await client.appSetting.findUnique({
    where: { key: FREE_LISTINGS_SETTING_KEY },
  });
  return Boolean(setting?.value);
};

// Get the current calendar date in Philippine time as a UTC date-only value.
const getManilaToday = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value])
  );

  return new Date(Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day)
  ));
};

// Admin dashboard analytics. Test products are excluded from all product metrics.
router.get('/analytics', async (_req, res) => {
  try {
    const today = getManilaToday();
    const startDate = new Date(today);
    startDate.setUTCDate(startDate.getUTCDate() - 29);

    const [
      registeredEmails,
      soldItems,
      totalListedItems,
      activeListings,
      visitorGroups,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.product.count({
        where: { isTestProduct: false, status: 'sold' },
      }),
      prisma.product.count({
        where: { isTestProduct: false },
      }),
      prisma.product.count({
        where: { isTestProduct: false, status: 'approved' },
      }),
      prisma.dailyVisitor.groupBy({
        by: ['visitDate'],
        where: {
          visitDate: { gte: startDate, lte: today },
        },
        _count: { _all: true },
      }),
    ]);

    const countsByDate = new Map(
      visitorGroups.map((group) => [
        group.visitDate.toISOString().slice(0, 10),
        group._count._all,
      ])
    );

    const visitorHistory = [];

    for (let offset = 0; offset < 30; offset++) {
      const date = new Date(startDate);
      date.setUTCDate(date.getUTCDate() + offset);
      const dateString = date.toISOString().slice(0, 10);

      visitorHistory.push({
        date: dateString,
        visitors: countsByDate.get(dateString) || 0,
      });
    }

    const todayString = today.toISOString().slice(0, 10);

    return res.json({
      registeredEmails,
      soldItems,
      totalListedItems,
      activeListings,
      todayVisitors: countsByDate.get(todayString) || 0,
      visitorHistory,
    });
  } catch (error) {
    console.error('Error fetching admin analytics:', error);
    return res.status(500).json({ error: 'Could not load admin analytics.' });
  }
});
// The fee-free switch is stored in MySQL so it persists across admin sessions/restarts.
router.get('/settings/free-listings', async (_req, res) => {
  try {
    res.json({ freeListingsEnabled: await getFreeListingsEnabled() });
  } catch (error) {
    console.error('Error fetching fee-free listing setting:', error);
    res.status(500).json({ error: 'Could not load listing fee settings.' });
  }
});

router.put('/settings/free-listings', async (req, res) => {
  try {
    const { enabled } = req.body;
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'The enabled setting must be true or false.' });
    }

    const currentEnabled = await getFreeListingsEnabled();
    if (currentEnabled === enabled) {
      return res.json({ freeListingsEnabled: enabled, message: 'Listing fee settings are already up to date.' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.appSetting.upsert({
        where: { key: FREE_LISTINGS_SETTING_KEY },
        create: { key: FREE_LISTINGS_SETTING_KEY, value: enabled },
        update: { value: enabled },
      });

      // Enabling fee-free mode waives in-progress fees, but listings still require
      // an administrator's approval before becoming public.
      if (enabled) {
        const affectedProducts = await tx.product.findMany({
          where: { status: { in: ['pending_review', 'fee_proposed', 'negotiating', 'awaiting_payment', 'payment_submitted'] } },
          select: { id: true, title: true, sellerId: true },
        });

        const affectedProductIds = affectedProducts.map((product) => product.id);
        if (affectedProductIds.length) {
          await tx.listingFee.updateMany({
            where: { productId: { in: affectedProductIds }, status: { in: ['pending', 'accepted', 'countered'] } },
            data: { status: 'waived' },
          });

          await tx.listingPayment.updateMany({
            where: { productId: { in: affectedProductIds }, status: 'submitted' },
            data: {
              status: 'rejected',
              reviewedById: req.user.userId,
              reviewNote: 'Listing fee waived because AdNU Trade enabled fee-free mode.',
              reviewedAt: new Date(),
            },
          });

          await tx.product.updateMany({
            where: { id: { in: affectedProductIds } },
            data: { listingFeeWaived: true },
          });
          await tx.product.updateMany({
            where: { id: { in: affectedProductIds }, status: { in: ['fee_proposed', 'negotiating', 'awaiting_payment', 'payment_submitted'] } },
            data: { status: 'pending_review' },
          });

          await tx.notification.createMany({
            data: affectedProducts.map((product) => ({
              userId: product.sellerId,
              type: 'listing_fee_waived',
              title: 'Your listing fee has been waived',
              body: `The fee for "${product.title}" has been waived. Your listing still needs admin approval before it becomes public.`,
              link: '#/listings',
              entityId: product.id,
            })),
          });
        }
      }
    });

    res.json({
      freeListingsEnabled: enabled,
      message: enabled
        ? 'Fee-free mode enabled. Unapproved and unpaid listings are fee-waived; any submitted payment awaiting verification is rejected, and listings requiring a fresh decision return to admin review.'
        : 'Fee-free mode disabled. Listings already submitted while fee-free mode was enabled keep their fee waiver; new approvals use the automatic four-tier fee schedule.',
    });
  } catch (error) {
    console.error('Error updating fee-free listing setting:', error);
    res.status(500).json({ error: 'Could not update listing fee settings.' });
  }
});

// Pending administrator accounts.
router.get('/pending-admins', async (req, res) => {
  try {
    const pendingAdmins = await prisma.user.findMany({
      where: { role: 'admin', isApproved: false, isVerified: true },
      select: { id: true, username: true, fullName: true, email: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json(pendingAdmins);
  } catch (error) {
    console.error('Error fetching pending admins:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/approve-admin/:id', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user || user.role !== 'admin') {
      return res.status(404).json({ error: 'Pending administrator account not found.' });
    }
    if (!user.isVerified) {
      return res.status(400).json({ error: 'The administrator must verify their email first.' });
    }
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isApproved: true },
      select: { id: true, username: true, fullName: true, email: true, role: true, isApproved: true },
    });
    res.json({ message: 'Administrator account successfully approved.', user: updatedUser });
  } catch (error) {
    console.error('Error approving admin account:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// New listings wait here until an administrator approves or rejects them.
router.get('/products/pending', async (req, res) => {
  try {
    const pendingProducts = await prisma.product.findMany({
      where: { status: 'pending_review' },
      include: {
        seller: { select: { id: true, username: true, fullName: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(pendingProducts);
  } catch (error) {
    console.error('Error fetching pending products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approval assigns the fixed fee from the submitted selling price. The seller
// sees the fee only after this transaction commits. The approved price is
// snapshotted so it cannot be changed after approval.
router.post('/products/:id/review', async (req, res) => {
  try {
    const productId = req.params.id;
    const adminId = req.user.userId;
    const action = String(req.body.action || '').trim().toLowerCase();
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    const isTestProduct = req.body.isTestProduct === undefined ? false : req.body.isTestProduct;

    if (typeof isTestProduct !== 'boolean') {
      return res.status(400).json({ error: 'isTestProduct must be a boolean.' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ error: 'The message must be 1,000 characters or fewer.' });
    }
    if (!['approve', 'approve_free', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid review action. Choose approve or reject.' });
    }
    if (action === 'reject' && !message) {
      return res.status(400).json({ error: 'A rejection reason is required so the seller receives an explanation.' });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (product.status !== 'pending_review') {
      return res.status(409).json({ error: 'This listing is no longer awaiting initial admin review. Refresh the queue.' });
    }

    if (action === 'reject') {
      const result = await prisma.$transaction(async (tx) => {
        const productTransition = await tx.product.updateMany({
          where: { id: productId, status: 'pending_review' },
          data: {
            status: 'rejected',
            rejectionReason: message,
            isTestProduct,
          },
        });
        if (productTransition.count !== 1) {
          const error = new Error('This listing is no longer in the review queue. Refresh the page.');
          error.statusCode = 409;
          throw error;
        }

        await tx.listingFee.updateMany({
          where: { productId, status: 'pending' },
          data: { status: 'rejected' },
        });

        await createNotification(tx, {
          userId: product.sellerId,
          type: 'listing_rejected',
          title: 'Your listing was rejected',
          body: `"${product.title}" was rejected. Reason: ${message}`,
          link: '#/listings',
          entityId: productId,
        });

        return tx.product.findUnique({ where: { id: productId } });
      });

      return res.json({
        message: 'Product listing rejected and the seller has been notified.',
        product: result,
      });
    }

    const requestedFreeApproval = action === 'approve_free';
    const result = await prisma.$transaction(async (tx) => {
      const currentProduct = await tx.product.findFirst({
        where: { id: productId, status: 'pending_review' },
      });
      if (!currentProduct) {
        const error = new Error('This listing is no longer awaiting review. Refresh the queue.');
        error.statusCode = 409;
        throw error;
      }

      const freeListingsEnabled = await getFreeListingsEnabled(tx);
      const feeWaived = freeListingsEnabled || currentProduct.listingFeeWaived;

      if (requestedFreeApproval && !feeWaived) {
        const error = new Error('This listing is not eligible for fee-free approval.');
        error.statusCode = 409;
        throw error;
      }

      // If this listing was previously approved and returned to review by the
      // fee-free switch, preserve its original price snapshot. Otherwise the
      // current pending-review price becomes the approval snapshot.
      const approvedPrice = currentProduct.approvedPrice ?? currentProduct.price;
      if (Number(approvedPrice) !== Number(currentProduct.price)) {
        const error = new Error('The listing price no longer matches its approved price snapshot. Refresh the queue and review it again.');
        error.statusCode = 409;
        throw error;
      }
      const { tier, fee } = getListingFeeForPrice(Number(approvedPrice));

      // Include the exact price read in this transaction in the conditional
      // transition. This prevents a concurrent seller edit from receiving a
      // fee calculated against a stale price.
      const productTransition = await tx.product.updateMany({
        where: {
          id: productId,
          status: 'pending_review',
          price: currentProduct.price,
          approvedPrice: currentProduct.approvedPrice,
        },
        data: {
          status: feeWaived ? 'approved' : 'awaiting_payment',
          isTestProduct,
          approvedPrice,
          listingFeeTier: tier,
          listingFeeWaived: feeWaived,
          rejectionReason: null,
        },
      });
      if (productTransition.count !== 1) {
        const error = new Error('The listing changed while it was being approved. Refresh the queue and try again.');
        error.statusCode = 409;
        throw error;
      }

      let assignedFee = null;
      if (!feeWaived) {
        // No seller/admin negotiation: create the final accepted fee record now.
        // The existing payment endpoints continue to use this accepted record.
        await tx.listingFee.updateMany({
          where: { productId, status: { in: ['pending', 'countered'] } },
          data: { status: 'rejected' },
        });
        assignedFee = await tx.listingFee.create({
          data: {
            productId,
            adminId,
            proposedFee: fee,
            proposedBy: 'admin',
            status: 'accepted',
            message: 'Automatically assigned from the approved selling price.',
          },
        });
      }

      const notificationBody = feeWaived
        ? `"${currentProduct.title}" was approved and is now visible in the marketplace. Its listing fee has been waived; no payment is required.${message ? `\n\nMessage from the administrator: ${message}` : ''}`
        : `Your product was approved and its listing fee was automatically assigned at ₱${Number(fee).toFixed(2)}. Submit your e-wallet transfer proof; the product will become public after payment verification.${message ? `\n\nMessage from the administrator: ${message}` : ''}`;

      await createNotification(tx, {
        userId: currentProduct.sellerId,
        type: feeWaived ? 'listing_approved' : 'listing_fee_assigned',
        title: feeWaived ? 'Your listing is now public' : 'Your listing was approved — fee assigned',
        body: notificationBody,
        link: '#/listings',
        entityId: productId,
      });

      const updatedProduct = await tx.product.findUnique({
        where: { id: productId },
        include: { listingFees: { orderBy: { createdAt: 'desc' }, take: 1 } },
      });
      return { product: updatedProduct, assignedFee };
    });

    return res.json({
      message: result.product.listingFeeWaived
        ? 'Listing approved for free and published on the marketplace.'
        : `Listing approved. Tier ${result.product.listingFeeTier} assigned a fixed ₱${Number(result.assignedFee.proposedFee).toFixed(2)} fee. The seller must pay before the product becomes public.`,
      ...result,
    });
  } catch (error) {
    console.error('Error reviewing product:', error);
    res.status(error.statusCode || 500).json({
      error: error.statusCode ? error.message : 'Internal server error',
    });
  }
});

// Payments submitted by sellers are kept private until an admin verifies them.
router.get('/listing-payments/pending', async (req, res) => {
  try {
    const payments = await prisma.listingPayment.findMany({
      where: { status: 'submitted' },
      include: {
        product: { select: { id: true, title: true, category: true, price: true, listingFeeTier: true, approvedPrice: true } },
        seller: { select: { id: true, username: true, fullName: true, email: true } },
        listingFee: { select: { id: true, proposedFee: true, proposedBy: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(payments);
  } catch (error) {
    console.error('Error fetching listing payments:', error);
    res.status(500).json({ error: 'Could not fetch pending listing payments.' });
  }
});

router.get('/listing-payments/:paymentId/proof', async (req, res) => {
  try {
    const payment = await prisma.listingPayment.findUnique({
      where: { id: req.params.paymentId },
      select: { proofImage: true },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment proof not found.' });
    }

    const proofUrl = getPaymentProofUrl(payment.proofImage);
    const cloudinaryResponse = await fetch(proofUrl);

    if (!cloudinaryResponse.ok) {
      console.error('Cloudinary proof retrieval failed:', cloudinaryResponse.status);
      return res.status(502).json({ error: 'Could not retrieve payment proof.' });
    }

    const contentType = cloudinaryResponse.headers.get('content-type');

    res.set({
      'Content-Type': contentType || 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });

    const fileBuffer = Buffer.from(await cloudinaryResponse.arrayBuffer());

    return res.send(fileBuffer);
  } catch (error) {
    console.error('Error serving payment proof:', error);
    return res.status(500).json({ error: 'Could not open payment proof.' });
  }
});

router.post('/listing-payments/:paymentId/review', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { action, reviewNote } = req.body;
    if (!['verify', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be verify or reject.' });
    }

    const payment = await prisma.listingPayment.findUnique({
      where: { id: paymentId },
      include: { product: true, listingFee: true },
    });
    if (!payment) return res.status(404).json({ error: 'Listing payment not found.' });
    if (payment.status !== 'submitted' || payment.product.status !== 'payment_submitted') {
      return res.status(409).json({ error: 'This payment has already been reviewed or is no longer awaiting verification.' });
    }
    if (payment.listingFee.status !== 'accepted') {
      return res.status(409).json({ error: 'The submitted payment is not linked to an accepted listing fee.' });
    }

    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const paymentTransition = await tx.listingPayment.updateMany({
        where: { id: paymentId, status: 'submitted' },
        data: {
          status: action === 'verify' ? 'verified' : 'rejected',
          reviewedById: req.user.userId,
          reviewNote: typeof reviewNote === 'string' ? reviewNote.trim() || null : null,
          reviewedAt: now,
        },
      });
      if (paymentTransition.count !== 1) {
        throw new Error('This payment has already been reviewed. Refresh the payment queue.');
      }
      const productTransition = await tx.product.updateMany({
        where: { id: payment.productId, status: 'payment_submitted' },
        data: { status: action === 'verify' ? 'approved' : 'awaiting_payment' },
      });
      if (productTransition.count !== 1) {
        throw new Error('The listing is no longer awaiting payment verification.');
      }
      const updatedPayment = await tx.listingPayment.findUnique({ where: { id: paymentId } });
      const updatedProduct = await tx.product.findUnique({ where: { id: payment.productId } });
      await createNotification(tx, {
        userId: payment.sellerId,
        type: action === 'verify' ? 'payment_verified' : 'payment_rejected',
        title: action === 'verify' ? 'Listing payment verified' : 'Listing payment needs attention',
        body: action === 'verify'
          ? `Your payment for "${payment.product.title}" was verified. The listing is now public.`
          : `Your payment proof for "${payment.product.title}" was rejected. ${typeof reviewNote === 'string' && reviewNote.trim() ? `Admin note: ${reviewNote.trim()}` : 'You may submit a new payment proof.'}`,
        link: '#/listings',
        entityId: payment.productId,
      });
      return { payment: updatedPayment, product: updatedProduct };
    });

    res.json({
      message: action === 'verify'
        ? 'Payment verified. The product is now public on the marketplace.'
        : 'Payment rejected. The seller can submit a new transfer proof.',
      ...result,
    });
  } catch (error) {
    console.error('Error reviewing listing payment:', error);
    res.status(500).json({ error: 'Could not review listing payment.' });
  }
});

module.exports = router;
