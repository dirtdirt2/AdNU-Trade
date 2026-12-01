
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');

describe('Product Endpoints', () => {
  const testProductId = '00000000-0000-4000-8000-000000000000';

  it('should allow guests to browse the public marketplace', async () => {
    const res = await request(app).get('/api/products');

    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('should allow guests to request product details', async () => {
    const res = await request(app).get(`/api/products/${testProductId}`);

    // The test UUID does not exist, but authentication is no longer required.
    expect(res.statusCode).toEqual(404);
    expect(res.body.error).toEqual('Product not found.');
  });

  it('should still require authentication to create products', async () => {
    const res = await request(app)
      .post('/api/products')
      .send({
        title: 'Unauthorized Test Item',
        description: 'Should not be saved',
        price: 100,
        category: 'Books',
      });

    expect(res.statusCode).toEqual(401);
  });

    it('should reject authenticated listing creation without an idempotency key', async () => {
    const token = jwt.sign(
      {
        userId: 'test-user',
        role: 'student',
        isVerified: true,
        isApproved: true,
      },
      process.env.JWT_SECRET
    );

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Missing Key Test',
        description: 'Should not be saved',
        price: 100,
        category: 'Books',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/submission key/i);
  });

  it('should reject an invalid listing idempotency key', async () => {
    const token = jwt.sign(
      {
        userId: 'test-user',
        role: 'student',
        isVerified: true,
        isApproved: true,
      },
      process.env.JWT_SECRET
    );

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'not-a-valid-uuid')
      .send({
        title: 'Invalid Key Test',
        description: 'Should not be saved',
        price: 100,
        category: 'Books',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/submission key/i);
  });

  it('does not expose the retired seller listing-fee negotiation endpoint', async () => {
    const res = await request(app)
      .post(`/api/products/${testProductId}/fee-response`)
      .send({ action: 'counter', counterOfferAmount: 10 });

    expect(res.statusCode).toBe(404);
  });

  it('should still require authentication to view personal listings', async () => {
    const res = await request(app).get('/api/products/my-listings');

    expect(res.statusCode).toEqual(401);
  });

  it('should still require authentication to purchase products', async () => {
    const res = await request(app).post(`/api/products/${testProductId}/buy`);

    expect(res.statusCode).toEqual(401);
  });
});
