// Test harness: an in-memory MongoDB and the real Express app. Nothing here talks to a
// hosted database, Redis, Stripe or an email provider.
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-test-access-secret-0001';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-test-refresh-secret-002';
for (const k of ['STRIPE_SECRET_KEY', 'RESEND_API_KEY', 'FIREBASE_PRIVATE_KEY', 'GOOGLE_CLIENT_ID']) {
  process.env[k] = '';
}

import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

let mongo;
let app;

export const start = async () => {
  // A one-node replica set, because order creation uses transactions.
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri(), { dbName: 'snkr_test' });
  ({ app } = await import('../src/app.js'));
  const { Product } = await import('../src/domains/products/products.model.js');
  await Product.init();
  return app;
};

export const stop = async () => {
  await mongoose.disconnect();
  await mongo?.stop();
};

export const reset = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

export const api = () => request(app);

let n = 0;
export const createUser = async ({ role = 'user', password = 'Passw0rd1' } = {}) => {
  n += 1;
  const email = `user${n}@example.com`;
  const res = await api().post('/api/auth/register').send({ name: `User ${n}`, email, password });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  let { accessToken, refreshToken, user } = res.body.data;
  if (role !== 'user') {
    const { User } = await import('../src/domains/auth/auth.model.js');
    await User.updateOne({ _id: user._id }, { role });
    const login = await api().post('/api/auth/login').send({ email, password });
    ({ accessToken, refreshToken, user } = login.body.data);
  }
  return { id: user._id, email, password, accessToken, refreshToken, auth: { Authorization: `Bearer ${accessToken}` } };
};

export const createProduct = async (overrides = {}) => {
  const { Product } = await import('../src/domains/products/products.model.js');
  n += 1;
  return Product.create({
    title: `Test Shoe ${n}`,
    description: 'A shoe that exists only in tests.',
    brand: 'Nike',
    category: 'running',
    price: 100,
    images: [{ url: 'https://example.com/shoe.jpg', isPrimary: true }],
    variants: [{ size: '9', stock: 5, sku: `SKU-${n}-9` }, { size: '10', stock: 1, sku: `SKU-${n}-10` }],
    ...overrides,
  });
};

export const address = {
  fullName: 'Test Buyer',
  line1: '12345 Main Street',
  city: 'Springfield',
  state: 'CA',
  country: 'US',
  postalCode: '90001',
};
