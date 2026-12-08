const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
  },
  dailyVisitor: {
    create: jest.fn(),
  },
};

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => mockPrisma),
}));

const visitorRoutes = require('../routes/visitors');

const app = express();
app.use(express.json());
app.use('/api/visitors', visitorRoutes);

describe('Daily Visitor Endpoint', () => {
  const originalSecret = process.env.JWT_SECRET;
  const visitorId = '550e8400-e29b-41d4-a716-446655440000';

  const createToken = (role = 'student', options = {}) => jwt.sign(
    {
      userId: 'test-user',
      role,
      isVerified: true,
      isApproved: true,
    },
    process.env.JWT_SECRET,
    options
  );

  beforeAll(() => {
    process.env.JWT_SECRET = 'visitor-test-secret';
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.user.findUnique.mockResolvedValue({
      role: 'student',
      isVerified: true,
    });
    mockPrisma.dailyVisitor.create.mockResolvedValue({
      id: 'visitor-record-1',
    });
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  it('records a guest visitor without requiring authentication', async () => {
    const res = await request(app)
      .post('/api/visitors')
      .send({ visitorId });

    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({ tracked: true });
    expect(mockPrisma.dailyVisitor.create).toHaveBeenCalledWith({
      data: {
        visitorId,
        visitDate: expect.any(Date),
      },
    });
    expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('does not count the same browser twice on the same day', async () => {
    const duplicateError = new Error('Unique constraint violation');
    duplicateError.code = 'P2002';

    mockPrisma.dailyVisitor.create.mockRejectedValue(duplicateError);

    const res = await request(app)
      .post('/api/visitors')
      .send({ visitorId });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      tracked: false,
      reason: 'already_counted_today',
    });
  });

  it('rejects an invalid visitor ID', async () => {
    const res = await request(app)
      .post('/api/visitors')
      .send({ visitorId: 'invalid-id' });

    expect(res.statusCode).toBe(400);
    expect(mockPrisma.dailyVisitor.create).not.toHaveBeenCalled();
  });

  it('rejects an expired authentication token', async () => {
    const expiredToken = createToken('student', {
      expiresIn: '-1s',
    });

    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${expiredToken}`)
      .send({ visitorId });

    expect(res.statusCode).toBe(401);
    expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
    expect(mockPrisma.dailyVisitor.create).not.toHaveBeenCalled();
  });

  it('does not count administrator accounts', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      role: 'admin',
      isVerified: true,
    });

    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${createToken('admin')}`)
      .send({ visitorId });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      tracked: false,
      reason: 'admin_account',
    });
    expect(mockPrisma.dailyVisitor.create).not.toHaveBeenCalled();
  });

  it('records a verified student visitor', async () => {
    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${createToken('student')}`)
      .send({ visitorId });

    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({ tracked: true });
    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'test-user' },
      select: {
        role: true,
        isVerified: true,
      },
    });
    expect(mockPrisma.dailyVisitor.create).toHaveBeenCalled();
  });

  it('excludes an administrator even when their token still says student', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      role: 'admin',
      isVerified: true,
    });

    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${createToken('student')}`)
      .send({ visitorId });

    expect(res.statusCode).toBe(200);
    expect(res.body.reason).toBe('admin_account');
    expect(mockPrisma.dailyVisitor.create).not.toHaveBeenCalled();
  });

  it('rejects an unverified account in the database', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      role: 'student',
      isVerified: false,
    });

    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${createToken('student')}`)
      .send({ visitorId });

    expect(res.statusCode).toBe(401);
    expect(mockPrisma.dailyVisitor.create).not.toHaveBeenCalled();
  });
});
