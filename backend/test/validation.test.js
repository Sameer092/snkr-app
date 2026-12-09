import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, reset, api, createUser, createProduct } from './helpers.js';

before(start);
after(stop);
beforeEach(reset);

test('product list caps the page size and refuses malformed filters', async () => {
  for (let i = 0; i < 3; i += 1) await createProduct({ brand: i === 0 ? 'Adidas' : 'Nike' });

  const ok = await api().get('/api/products?limit=2&brand=Nike,Puma&sortBy=price_asc');
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.length, 2);
  assert.equal(ok.body.pagination.total, 2);

  for (const q of ['limit=100000', 'limit=0', 'page=-1', 'brand[]=x', 'brand[$ne]=x', 'sortBy=nope', 'unknown=1', 'minPrice=abc']) {
    const res = await api().get(`/api/products?${q}`);
    assert.equal(res.status, 400, q);
  }
});

test('search applies filters and tolerates an empty query', async () => {
  await createProduct({ title: 'Runner Alpha', brand: 'Nike' });
  await createProduct({ title: 'Runner Beta', brand: 'Adidas' });

  const all = await api().get('/api/products/search?q=runner');
  assert.equal(all.body.data.length, 2);
  const nike = await api().get('/api/products/search?q=runner&brand=Nike');
  assert.equal(nike.body.data.length, 1);
  const empty = await api().get('/api/products/search');
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.data, []);
});

test('cart input is validated', async () => {
  const u = await createUser();
  const p = await createProduct();
  const bad = [
    { productId: 'abc', size: '9', quantity: 1 },
    { productId: p.id, size: '9', quantity: 0 },
    { productId: p.id, size: '9', quantity: 11 },
    { productId: p.id, size: '9', quantity: '2' },
    { productId: { $ne: null }, size: '9', quantity: 1 },
    { productId: p.id, size: '9', quantity: 1, savedForLater: true },
  ];
  for (const body of bad) {
    const res = await api().post('/api/cart/add').set(u.auth).send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  assert.equal((await api().post('/api/cart/add').set(u.auth).send({ productId: p.id, size: '9' })).status, 200);
  assert.equal((await api().post('/api/cart/add').set(u.auth).send({ productId: p.id, size: '10', quantity: 2 })).status, 400);
  assert.equal((await api().post('/api/cart/add').set(u.auth).send({ productId: p.id, size: '44', quantity: 1 })).status, 400);

  assert.equal((await api().post('/api/cart/apply-coupon').set(u.auth).send({})).status, 400);
  assert.equal((await api().post('/api/cart/apply-coupon').set(u.auth).send({ couponCode: { $ne: '' } })).status, 400);
  assert.equal((await api().post('/api/cart/apply-coupon').set(u.auth).send({ couponCode: 'NOPE' })).status, 404);
  assert.equal((await api().patch('/api/cart/items/not-an-id').set(u.auth).send({ quantity: 1 })).status, 400);
});

test('reviews are validated and one user keeps one review per product', async () => {
  const u = await createUser();
  const p = await createProduct();
  for (const body of [{ rating: 99, comment: 'x' }, { rating: 5 }, { rating: 4.5, comment: 'x' }, { rating: 5, comment: 'x', verified: true }]) {
    const res = await api().post(`/api/products/${p.id}/reviews`).set(u.auth).send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  await api().post(`/api/products/${p.id}/reviews`).set(u.auth).send({ rating: 5, comment: 'Great' });
  const second = await api().post(`/api/products/${p.id}/reviews`).set(u.auth).send({ rating: 3, comment: 'Changed my mind' });
  assert.equal(second.body.data.reviews.length, 1);
  assert.equal(second.body.data.reviews[0].rating, 3);
});

test('wishlist refuses bad ids and unknown products', async () => {
  const u = await createUser();
  const p = await createProduct();
  assert.equal((await api().post('/api/wishlist/xyz/toggle').set(u.auth)).status, 400);
  assert.equal((await api().post('/api/wishlist/aaaaaaaaaaaaaaaaaaaaaaaa/toggle').set(u.auth)).status, 404);
  const on = await api().post(`/api/wishlist/${p.id}/toggle`).set(u.auth);
  assert.equal(on.body.data.action, 'added');
  const off = await api().post(`/api/wishlist/${p.id}/toggle`).set(u.auth);
  assert.equal(off.body.data.action, 'removed');
});

test('malformed and oversized bodies get a clean 4xx, unknown routes a 404', async () => {
  const broken = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
  assert.equal(broken.status, 400);
  const huge = await api().post('/api/auth/login').send({ email: 'a@example.com', password: 'x'.repeat(200 * 1024) });
  assert.equal(huge.status, 413);
  assert.equal((await api().get('/api/nope')).status, 404);
});
