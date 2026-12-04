const request = require('supertest');
const { app } = require('../src/server');
const { connectTestDB, closeTestDB, clearTestDB, createTestUser } = require('./setup');
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');

beforeAll(connectTestDB);
afterAll(closeTestDB);
beforeEach(clearTestDB);

describe('Wishlist & Reviews', () => {
  let customer, customer2, seller, product;

  beforeEach(async () => {
    customer = await createTestUser({ email: 'c1@w.test', role: 'customer' });
    customer2 = await createTestUser({ email: 'c2@w.test', role: 'customer' });
    seller = await createTestUser({ email: 's@w.test', role: 'seller' });
    const category = await Category.create({ name: 'Gadgets', slug: 'gadgets' });
    product = await Product.create({
      name: 'Test Gadget',
      description: 'A gadget for testing',
      priceCents: 1000,
      category: category._id,
      seller: seller.user._id,
      stock: 10
    });
  });

  const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

  it('adds, lists (no duplicates) and removes wishlist items', async () => {
    await request(app).post('/api/v1/wishlist').set(auth(customer)).send({ productId: product._id.toString() }).expect(200);
    await request(app).post('/api/v1/wishlist').set(auth(customer)).send({ productId: product._id.toString() }).expect(200);

    const list = await request(app).get('/api/v1/wishlist').set(auth(customer)).expect(200);
    expect(list.body.data.products).toHaveLength(1);

    const del = await request(app).delete(`/api/v1/wishlist/${product._id}`).set(auth(customer)).expect(200);
    expect(del.body.data.products).toHaveLength(0);
  });

  it('blocks sellers and anonymous users from the wishlist', async () => {
    await request(app).get('/api/v1/wishlist').expect(401);
    await request(app).get('/api/v1/wishlist').set(auth(seller)).expect(403);
  });

  it('rejects an invalid product id and unknown product', async () => {
    await request(app).post('/api/v1/wishlist').set(auth(customer)).send({ productId: 'abc' }).expect(400);
    await request(app)
      .post('/api/v1/wishlist')
      .set(auth(customer))
      .send({ productId: '507f1f77bcf86cd799439011' })
      .expect(404);
  });

  it('creates/updates one review per user and recalculates the rating', async () => {
    const url = `/api/v1/products/${product._id}/reviews`;
    await request(app).post(url).set(auth(customer)).send({ rating: 5, comment: 'Great' }).expect(201);
    await request(app).post(url).set(auth(customer2)).send({ rating: 3 }).expect(201);
    // update instead of duplicate
    await request(app).post(url).set(auth(customer2)).send({ rating: 4 }).expect(201);

    const p = await request(app).get(`/api/v1/products/${product._id}`).expect(200);
    expect(p.body.data.product.ratingCount).toBe(2);
    expect(p.body.data.product.ratingAvg).toBe(4.5);

    const reviews = await request(app).get(url).expect(200);
    expect(reviews.body.data.reviews).toHaveLength(2);
  });

  it('validates rating range and forbids sellers from reviewing', async () => {
    const url = `/api/v1/products/${product._id}/reviews`;
    await request(app).post(url).set(auth(customer)).send({ rating: 9 }).expect(400);
    await request(app).post(url).set(auth(seller)).send({ rating: 5 }).expect(403);
  });

  it('lets a customer delete their review and resets the rating', async () => {
    const url = `/api/v1/products/${product._id}/reviews`;
    await request(app).post(url).set(auth(customer)).send({ rating: 5 }).expect(201);
    await request(app).delete(url).set(auth(customer)).expect(200);
    const p = await request(app).get(`/api/v1/products/${product._id}`).expect(200);
    expect(p.body.data.product.ratingCount).toBe(0);
  });
});
