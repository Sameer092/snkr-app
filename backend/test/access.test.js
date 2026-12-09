import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, reset, api, createUser, createProduct, address } from './helpers.js';
import { canJoinOrder } from '../src/sockets/orderSocket.js';
import { Product } from '../src/domains/products/products.model.js';

before(start);
after(stop);
beforeEach(reset);

const placeOrder = async (user, product) => {
  await api().post('/api/cart/add').set(user.auth).send({ productId: product.id, size: '9', quantity: 1 });
  const res = await api().post('/api/orders').set(user.auth).send({ shippingAddress: address, paymentMethod: 'cod' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data.order;
};

test('anonymous callers can browse products but nothing else', async () => {
  const p = await createProduct();
  assert.equal((await api().get('/api/products')).status, 200);
  assert.equal((await api().get(`/api/products/${p.id}`)).status, 200);
  assert.equal((await api().get(`/api/products/${p.slug}`)).status, 200);

  const blocked = [
    ['get', '/api/cart'], ['post', '/api/cart/add'], ['get', '/api/orders/my-orders'],
    ['get', '/api/orders'], ['post', '/api/orders'], ['get', '/api/wishlist'],
    ['post', `/api/products/${p.id}/reviews`], ['post', '/api/products'],
    ['put', `/api/products/${p.id}`], ['delete', `/api/products/${p.id}`],
  ];
  for (const [method, path] of blocked) {
    const res = await api()[method](path).send({});
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('a user cannot read, cancel or follow another user\'s order', async () => {
  const [alice, bob, admin] = [await createUser(), await createUser(), await createUser({ role: 'admin' })];
  const order = await placeOrder(alice, await createProduct());

  assert.equal((await api().get(`/api/orders/${order._id}`).set(alice.auth)).status, 200);
  assert.equal((await api().get(`/api/orders/${order._id}`).set(bob.auth)).status, 403);
  assert.equal((await api().patch(`/api/orders/${order._id}/cancel`).set(bob.auth).send({})).status, 404);
  assert.equal((await api().get(`/api/orders/${order._id}`).set(admin.auth)).status, 200);

  const mine = await api().get('/api/orders/my-orders').set(bob.auth);
  assert.equal(mine.body.data.length, 0);

  // Socket rooms: only the owner and staff may join an order's live updates.
  assert.equal(await canJoinOrder({ userId: alice.id, role: 'user' }, order._id), true);
  assert.equal(await canJoinOrder({ userId: bob.id, role: 'user' }, order._id), false);
  assert.equal(await canJoinOrder({ userId: admin.id, role: 'admin' }, order._id), true);
  assert.equal(await canJoinOrder({ userId: bob.id, role: 'user' }, { $ne: null }), false);
});

test('a user cannot change another user\'s cart', async () => {
  const [alice, bob] = [await createUser(), await createUser()];
  const p = await createProduct();
  const added = await api().post('/api/cart/add').set(alice.auth).send({ productId: p.id, size: '9', quantity: 2 });
  const itemId = added.body.data.cart.items[0]._id;

  assert.equal((await api().patch(`/api/cart/items/${itemId}`).set(bob.auth).send({ quantity: 1 })).status, 404);
  assert.equal((await api().delete(`/api/cart/items/${itemId}`).set(bob.auth)).status, 404);
  const cart = await api().get('/api/cart').set(alice.auth);
  assert.equal(cart.body.data.cart.items[0].quantity, 2);
});

test('admin routes refuse ordinary users and work for admins', async () => {
  const [user, admin] = [await createUser(), await createUser({ role: 'admin' })];
  const p = await createProduct();
  const order = await placeOrder(user, p);
  const newProduct = { title: 'Brand New Shoe', description: 'Created through the API.', brand: 'Puma', category: 'running', price: 90 };

  assert.equal((await api().get('/api/orders').set(user.auth)).status, 403);
  assert.equal((await api().patch(`/api/orders/${order._id}/status`).set(user.auth).send({ status: 'confirmed' })).status, 403);
  assert.equal((await api().post('/api/products').set(user.auth).send(newProduct)).status, 403);
  assert.equal((await api().put(`/api/products/${p.id}`).set(user.auth).send({ price: 1 })).status, 403);
  assert.equal((await api().delete(`/api/products/${p.id}`).set(user.auth)).status, 403);
  assert.equal((await Product.findById(p.id)).price, 100);

  assert.equal((await api().get('/api/orders').set(admin.auth)).status, 200);
  assert.equal((await api().post('/api/products').set(admin.auth).send(newProduct)).status, 201);
  const updated = await api().put(`/api/products/${p.id}`).set(admin.auth).send({ variants: [{ size: '8', stock: 3 }] });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.product.totalStock, 3);
  assert.deepEqual(updated.body.data.product.availableSizes, ['8']);
});

test('admin product update refuses fields that are not editable', async () => {
  const admin = await createUser({ role: 'admin' });
  const p = await createProduct();
  for (const body of [{ soldCount: 999 }, { ratingsAverage: 5 }, { reviews: [] }, { price: -1 }]) {
    const res = await api().put(`/api/products/${p.id}`).set(admin.auth).send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
});
