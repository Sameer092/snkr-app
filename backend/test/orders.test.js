import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, reset, api, createUser, createProduct, address } from './helpers.js';
import { Product } from '../src/domains/products/products.model.js';
import { Order } from '../src/domains/orders/orders.model.js';
import { Coupon } from '../src/domains/coupons/coupons.model.js';
import { handleStripeEvent } from '../src/domains/orders/orders.service.js';
import { round2, effectivePrice, computeTotals } from '../src/utils/money.js';

before(start);
after(stop);
beforeEach(reset);

const add = (user, product, size = '9', quantity = 1) =>
  api().post('/api/cart/add').set(user.auth).send({ productId: product.id, size, quantity });
const checkout = (user, extra = {}) =>
  api().post('/api/orders').set(user.auth).send({ shippingAddress: address, paymentMethod: 'cod', ...extra });
const stock = async (product, size = '9') =>
  (await Product.findById(product.id)).variants.find((v) => v.size === size).stock;

test('money helpers round to cents and respect the sale window', () => {
  assert.equal(round2(112.58999999999999), 112.59);
  assert.equal(round2(1.005), 1.01);
  const now = new Date('2026-01-10');
  assert.equal(effectivePrice({ price: 100, salePrice: 80 }, now), 80);
  assert.equal(effectivePrice({ price: 100, salePrice: 80, saleEndsAt: '2026-01-09' }, now), 100);
  assert.equal(effectivePrice({ price: 100, salePrice: 80, saleEndsAt: '2026-01-11' }, now), 80);
  assert.equal(effectivePrice({ price: 100, salePrice: 120 }, now), 100);
  assert.equal(effectivePrice({ price: 100, salePrice: null }, now), 100);
  assert.deepEqual(computeTotals(95, 0), { subtotal: 95, discountAmount: 0, shippingCost: 9.99, taxAmount: 7.6, totalAmount: 112.59 });
  assert.deepEqual(computeTotals(200, 20), { subtotal: 200, discountAmount: 20, shippingCost: 0, taxAmount: 14.4, totalAmount: 194.4 });
  assert.equal(computeTotals(50, 500).totalAmount, 9.99);
});

test('cash-on-delivery order: totals, stock and cart', async () => {
  const u = await createUser();
  const p = await createProduct({ price: 95 });
  await add(u, p, '9', 2);

  const res = await checkout(u);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const { order } = res.body.data;
  assert.equal(order.subtotal, 190);
  assert.equal(order.shippingCost, 0);
  assert.equal(order.taxAmount, 15.2);
  assert.equal(order.totalAmount, 205.2);
  assert.match(order.orderNumber, /^SNK-\d+-\d{5}$/);
  assert.equal(await stock(p), 3);
  assert.equal((await Product.findById(p.id)).totalStock, 4);

  const cart = await api().get('/api/cart').set(u.auth);
  assert.equal(cart.body.data.cart.items.length, 0);
  assert.equal((await checkout(u)).status, 400);
});

test('an expired sale price is not charged', async () => {
  const u = await createUser();
  const p = await createProduct({ price: 100, salePrice: 50, saleEndsAt: new Date(Date.now() - 86400000) });
  await add(u, p);
  const res = await checkout(u);
  assert.equal(res.body.data.order.items[0].unitPrice, 100);
});

test('two buyers cannot both get the last pair', async () => {
  const [alice, bob] = [await createUser(), await createUser()];
  const p = await createProduct();
  await add(alice, p, '10');
  await add(bob, p, '10');

  const results = await Promise.all([checkout(alice), checkout(bob)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
  assert.equal(await stock(p, '10'), 0);
  assert.equal(await Order.countDocuments(), 1);
});

test('a failed checkout puts back everything it took', async () => {
  const [alice, bob] = [await createUser(), await createUser()];
  const [a, b] = [await createProduct(), await createProduct()];
  await add(alice, a, '9', 2);
  await add(alice, b, '10', 1);
  // Bob buys the last size 10 of product b after Alice added it to her cart.
  await add(bob, b, '10');
  assert.equal((await checkout(bob)).status, 201);

  const res = await checkout(alice);
  assert.equal(res.status, 400);
  assert.equal(await stock(a), 5, 'stock reserved for the first line is returned');
  assert.equal(await Order.countDocuments({ user: alice.id }), 0);
  assert.equal((await api().get('/api/cart').set(alice.auth)).body.data.cart.items.length, 2);
});

test('card order without Stripe is refused and leaves nothing behind', async () => {
  const u = await createUser();
  const p = await createProduct();
  await add(u, p);
  const res = await checkout(u, { paymentMethod: 'stripe' });
  assert.equal(res.status, 503);
  assert.equal(await Order.countDocuments(), 0);
  assert.equal(await stock(p), 5);
  assert.equal((await checkout(u, { paymentMethod: 'apple_pay' })).status, 400);
});

test('coupons: discount applied, single use per user, usage limit, invalid code refused', async () => {
  const [alice, bob] = [await createUser(), await createUser()];
  const p = await createProduct({ price: 200 });
  await Coupon.create({ code: 'TEN', type: 'percentage', value: 10, usageLimit: 1 });

  await add(alice, p);
  const applied = await api().post('/api/cart/apply-coupon').set(alice.auth).send({ couponCode: 'ten' });
  assert.equal(applied.body.data.discount, 20);
  const first = await checkout(alice);
  assert.equal(first.body.data.order.discountAmount, 20);
  assert.equal(first.body.data.order.taxAmount, 14.4);
  assert.equal(first.body.data.order.totalAmount, 194.4);

  await add(bob, p);
  const second = await checkout(bob, { couponCode: 'TEN' });
  assert.equal(second.status, 400, 'usage limit reached');
  assert.equal(await stock(p), 4, 'refused checkout returns its stock');
  assert.equal((await checkout(bob, { couponCode: 'NOPE' })).status, 400);
  assert.equal((await Coupon.findOne({ code: 'TEN' })).usedCount, 1);
});

test('customer cancel restores stock once and only while the order is early', async () => {
  const [u, admin] = [await createUser(), await createUser({ role: 'admin' })];
  const p = await createProduct();
  await add(u, p, '9', 2);
  const { order } = (await checkout(u)).body.data;

  const both = await Promise.all([
    api().patch(`/api/orders/${order._id}/cancel`).set(u.auth).send({ reason: 'Changed my mind' }),
    api().patch(`/api/orders/${order._id}/cancel`).set(u.auth).send({}),
  ]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
  assert.equal(await stock(p), 5);

  await add(u, p);
  const second = (await checkout(u)).body.data.order;
  for (const status of ['confirmed', 'processing', 'shipped']) {
    const res = await api().patch(`/api/orders/${second._id}/status`).set(admin.auth).send({ status });
    assert.equal(res.status, 200, status);
  }
  assert.equal((await api().patch(`/api/orders/${second._id}/cancel`).set(u.auth).send({})).status, 400);
});

test('admin status flow: illegal jumps refused, cancel restocks, delivered COD is paid, refund works', async () => {
  const [u, admin] = [await createUser(), await createUser({ role: 'admin' })];
  const p = await createProduct();
  const setStatus = (id, status) => api().patch(`/api/orders/${id}/status`).set(admin.auth).send({ status });

  await add(u, p);
  const a = (await checkout(u)).body.data.order;
  assert.equal((await setStatus(a._id, 'delivered')).status, 400);
  assert.equal((await setStatus(a._id, 'nonsense')).status, 400);
  assert.equal((await setStatus(a._id, 'cancelled')).status, 200);
  assert.equal(await stock(p), 5);
  assert.equal((await setStatus(a._id, 'confirmed')).status, 400);

  await add(u, p);
  const b = (await checkout(u)).body.data.order;
  for (const status of ['confirmed', 'processing', 'shipped', 'delivered']) {
    assert.equal((await setStatus(b._id, status)).status, 200, status);
  }
  assert.equal((await Order.findById(b._id)).paymentStatus, 'paid');
  const refunded = await setStatus(b._id, 'refunded');
  assert.equal(refunded.status, 200);
  const stored = await Order.findById(b._id);
  assert.equal(stored.orderStatus, 'refunded');
  assert.equal(stored.paymentStatus, 'refunded');

  const list = await api().get('/api/orders?status=refunded').set(admin.auth);
  assert.equal(list.body.data.length, 1);
});

test('super_admin can read any order', async () => {
  const [u, boss] = [await createUser(), await createUser({ role: 'super_admin' })];
  await add(u, await createProduct());
  const { order } = (await checkout(u)).body.data;
  assert.equal((await api().get(`/api/orders/${order._id}`).set(boss.auth)).status, 200);
});

test('stripe events: success confirms once, failure cancels and restocks, cancelled orders stay cancelled', async () => {
  const u = await createUser();
  const p = await createProduct();
  const cardOrder = async (pi) => {
    await add(u, p);
    const { order } = (await checkout(u)).body.data;
    await Order.updateOne({ _id: order._id }, { paymentMethod: 'stripe', paymentStatus: 'processing', stripePaymentIntentId: pi });
    return order._id;
  };
  const event = (type, id) => ({ type, data: { object: { id } } });

  const paid = await cardOrder('pi_paid');
  await handleStripeEvent(event('payment_intent.succeeded', 'pi_paid'));
  await handleStripeEvent(event('payment_intent.succeeded', 'pi_paid'));
  let o = await Order.findById(paid);
  assert.equal(o.paymentStatus, 'paid');
  assert.equal(o.orderStatus, 'confirmed');
  assert.equal(o.trackingEvents.filter((e) => e.status === 'confirmed').length, 1);

  const failed = await cardOrder('pi_failed');
  assert.equal(await stock(p), 3);
  await handleStripeEvent(event('payment_intent.payment_failed', 'pi_failed'));
  o = await Order.findById(failed);
  assert.equal(o.paymentStatus, 'failed');
  assert.equal(o.orderStatus, 'cancelled');
  assert.equal(await stock(p), 4);

  const late = await cardOrder('pi_late');
  await api().patch(`/api/orders/${late}/cancel`).set(u.auth).send({});
  await handleStripeEvent(event('payment_intent.succeeded', 'pi_late'));
  o = await Order.findById(late);
  assert.equal(o.orderStatus, 'cancelled');
  assert.equal(o.paymentStatus, 'refunded');

  await handleStripeEvent(event('payment_intent.succeeded', 'pi_unknown'));
  await handleStripeEvent({ type: 'something.else', data: { object: {} } });
});
