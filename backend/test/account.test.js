import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, reset, api, createUser, createProduct, address } from './helpers.js';
import { User } from '../src/domains/auth/auth.model.js';
import { Cart } from '../src/domains/cart/cart.model.js';
import { Order } from '../src/domains/orders/orders.model.js';
import { Product } from '../src/domains/products/products.model.js';
import { templates } from '../src/lib/email.js';

before(start);
after(stop);
beforeEach(reset);

test('account deletion needs the password and removes personal data', async () => {
  const [alice, bob, admin] = [await createUser(), await createUser(), await createUser({ role: 'admin' })];
  const p = await createProduct();
  await api().post('/api/cart/add').set(alice.auth).send({ productId: p.id, size: '9', quantity: 1 });
  const { order } = (await api().post('/api/orders').set(alice.auth).send({ shippingAddress: address, paymentMethod: 'cod' })).body.data;
  await api().post('/api/cart/add').set(alice.auth).send({ productId: p.id, size: '9', quantity: 1 });
  await api().post(`/api/products/${p.id}/reviews`).set(alice.auth).send({ rating: 5, comment: 'Mine' });
  await api().post(`/api/products/${p.id}/reviews`).set(bob.auth).send({ rating: 4, comment: 'Bob' });

  assert.equal((await api().delete('/api/auth/me').send({ password: alice.password })).status, 401, 'anonymous');
  assert.equal((await api().delete('/api/auth/me').set(alice.auth).send({})).status, 401, 'no password');
  assert.equal((await api().delete('/api/auth/me').set(alice.auth).send({ password: 'wrong-pass1' })).status, 401, 'wrong password');
  assert.equal(await User.countDocuments({ _id: alice.id }), 1);

  const res = await api().delete('/api/auth/me').set(alice.auth).send({ password: alice.password });
  assert.equal(res.status, 200);

  assert.equal(await User.countDocuments({ _id: alice.id }), 0);
  assert.equal(await Cart.countDocuments({ user: alice.id }), 0);
  const reviews = (await Product.findById(p.id)).reviews;
  assert.equal(reviews.length, 1);
  assert.equal(reviews[0].comment, 'Bob');
  assert.equal(await User.countDocuments({ _id: bob.id }), 1, 'other users are untouched');

  // The old session is dead in every way.
  assert.equal((await api().get('/api/auth/me').set(alice.auth)).status, 401);
  assert.equal((await api().post('/api/auth/refresh-token').send({ refreshToken: alice.refreshToken })).status, 401);
  assert.equal((await api().post('/api/auth/login').send({ email: alice.email, password: alice.password })).status, 401);

  // The order stays for the shop's records and staff can still open it.
  assert.equal(await Order.countDocuments({ _id: order._id }), 1);
  assert.equal((await api().get(`/api/orders/${order._id}`).set(admin.auth)).status, 200);
  assert.equal((await api().get('/api/orders').set(admin.auth)).status, 200);
  assert.equal((await api().get(`/api/orders/${order._id}`).set(bob.auth)).status, 403);
});

test('the reset email carries the code and no dead link', () => {
  const html = templates.passwordReset('a'.repeat(64)).html;
  assert.ok(html.includes('a'.repeat(64)));
  assert.ok(!html.includes('href='));
});
