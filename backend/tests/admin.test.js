const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');

describe('Admin Endpoints', () => {
  const createToken = (role = 'admin') => jwt.sign(
    {
      userId: 'test-user',
      role,
      isVerified: true,
      isApproved: true,
    },
    process.env.JWT_SECRET
  );

  it('should block unauthenticated users from accessing pending admin products', async () => {
    const res = await request(app)
      .get('/api/admin/products/pending');

    expect([401, 403]).toContain(res.statusCode);
  });

  it('should block unauthenticated users from accessing admin analytics', async () => {
    const res = await request(app)
      .get('/api/admin/analytics');

    expect([401, 403]).toContain(res.statusCode);
  });

  it('should block authenticated non-admin users from accessing admin analytics', async () => {
    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${createToken('student')}`);

    expect(res.statusCode).toBe(403);
  });

  it('should return numeric analytics metrics to administrators', async () => {
    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${createToken()}`);

    expect(res.statusCode).toBe(200);

    expect(res.body).toEqual({
      registeredEmails: expect.any(Number),
      soldItems: expect.any(Number),
      totalListedItems: expect.any(Number),
      activeListings: expect.any(Number),
      todayVisitors: expect.any(Number),
      visitorHistory: expect.any(Array),
    });

    expect(res.body.visitorHistory).toHaveLength(30);

    expect(res.body.visitorHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          visitors: expect.any(Number),
        }),
      ])
    );
  });

  it('should reject a non-boolean test product designation', async () => {
    const res = await request(app)
      .post('/api/admin/products/00000000-0000-4000-8000-000000000000/review')
      .set('Authorization', `Bearer ${createToken()}`)
      .send({
        action: 'approve',
        isTestProduct: 'true',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/must be a boolean/i);
  });
});