const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const ALLOWED_ROLES = new Set(['student', 'teacher', 'staff', 'admin']);

const getManilaVisitDate = () => {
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

const isValidVisitorId = (value) => (
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
);

router.post('/', async (req, res) => {
  try {
    const { visitorId } = req.body || {};

    if (!isValidVisitorId(visitorId)) {
      return res.status(400).json({
        error: 'A valid visitor ID is required.',
      });
    }

    const authHeader = req.headers.authorization;
    let user = null;

    if (authHeader !== undefined) {
      const [scheme, token, ...extraParts] = authHeader.split(' ');

      if (
        scheme !== 'Bearer' ||
        !token ||
        extraParts.length > 0
      ) {
        return res.status(401).json({
          error: 'Invalid authorization header.',
        });
      }

      let payload;

      try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
      } catch (_error) {
        return res.status(401).json({
          error: 'Invalid or expired token.',
        });
      }

      if (
        !payload ||
        typeof payload.userId !== 'string' ||
        !payload.userId ||
        payload.isVerified !== true ||
        !ALLOWED_ROLES.has(payload.role)
      ) {
        return res.status(401).json({
          error: 'Your session is no longer valid. Please sign in again.',
        });
      }

      user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          role: true,
          isVerified: true,
        },
      });

      if (!user || user.isVerified !== true || !ALLOWED_ROLES.has(user.role)) {
        return res.status(401).json({
          error: 'Your account session is no longer valid.',
        });
      }

      // Administrator accounts are never included in visitor analytics.
      if (user.role === 'admin') {
        return res.json({
          tracked: false,
          reason: 'admin_account',
        });
      }
    }

    const visitDate = getManilaVisitDate();

    try {
      await prisma.dailyVisitor.create({
        data: {
          visitorId,
          visitDate,
        },
      });

      return res.status(201).json({
        tracked: true,
      });
    } catch (error) {
      // Repeated requests from the same browser on the same day are harmless.
      if (error.code === 'P2002') {
        return res.json({
          tracked: false,
          reason: 'already_counted_today',
        });
      }

      throw error;
    }
  } catch (error) {
    console.error('Error recording daily visitor:', error);
    return res.status(500).json({
      error: 'Could not record visitor.',
    });
  }
});

module.exports = router;
