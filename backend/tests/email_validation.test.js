const request = require('supertest');
const { app } = require('../src/server');
const { connectTestDB, closeTestDB, clearTestDB } = require('./setup');

beforeAll(connectTestDB);
afterAll(closeTestDB);
beforeEach(clearTestDB);

// Regression: Joi's default TLD list rejected seeded accounts such as admin@shop.test
describe('Email validation', () => {
  it('accepts non-public TLDs like .test on register and login', async () => {
    const creds = { email: 'admin2@shop.test', password: 'Password@123' };
    await request(app).post('/api/v1/auth/register').send({ name: 'Shop Tester', ...creds }).expect(201);
    const res = await request(app).post('/api/v1/auth/login').send(creds).expect(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('still rejects malformed emails', async () => {
    await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email', password: 'x' }).expect(400);
  });
});
