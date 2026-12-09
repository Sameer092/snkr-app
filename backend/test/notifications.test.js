import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';
import { start, stop, reset, api, createUser, createProduct, address } from './helpers.js';
import { User } from '../src/domains/auth/auth.model.js';
import { notificationService, notifyUser, isExpoToken } from '../src/lib/notifications.js';
import { httpServer } from '../src/app.js';

const EXPO_A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const EXPO_B = 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]';

// Every push goes to this list instead of the network.
let sent = [];
let deadTokens = [];
const realFetch = notificationService.fetch;
let port;

before(async () => {
  await start();
  notificationService.fetch = async (_url, init) => {
    const messages = JSON.parse(init.body);
    sent.push(...messages);
    return {
      json: async () => ({
        data: messages.map((m) =>
          deadTokens.includes(m.to)
            ? { status: 'error', details: { error: 'DeviceNotRegistered' } }
            : { status: 'ok' },
        ),
      }),
    };
  };
  await new Promise((resolve) => httpServer.listen(0, resolve));
  port = httpServer.address().port;
});
after(async () => {
  notificationService.fetch = realFetch;
  await new Promise((resolve) => httpServer.close(resolve));
  await stop();
});
beforeEach(async () => {
  await reset();
  sent = [];
  deadTokens = [];
});

const placeOrder = async (user) => {
  const p = await createProduct();
  await api().post('/api/cart/add').set(user.auth).send({ productId: p.id, size: '9', quantity: 1 });
  const res = await api().post('/api/orders').set(user.auth).send({ shippingAddress: address, paymentMethod: 'cod' });
  return res.body.data.order;
};
const tokensOf = async (u) => (await User.findById(u.id)).fcmTokens;

test('notification preferences are saved one switch at a time', async () => {
  const u = await createUser();
  const res = await api().patch('/api/auth/me/notification-preferences').set(u.auth).send({ promotions: false });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.user.notificationPreferences, {
    orderUpdates: true, promotions: false, newArrivals: true, priceDrops: true,
  });

  const me = await api().get('/api/auth/me').set(u.auth);
  assert.equal(me.body.data.user.notificationPreferences.promotions, false);

  assert.equal((await api().patch('/api/auth/me/notification-preferences').send({ promotions: true })).status, 401);
  for (const body of [{}, { promotions: 'no' }, { role: 'admin' }, { orderUpdates: true, extra: 1 }]) {
    const bad = await api().patch('/api/auth/me/notification-preferences').set(u.auth).send(body);
    assert.equal(bad.status, 400, JSON.stringify(body));
  }
});

test('a device token belongs to one account at a time and is never returned', async () => {
  const [alice, bob] = [await createUser(), await createUser()];
  assert.equal((await api().post('/api/auth/me/push-token').send({ token: EXPO_A })).status, 401);
  assert.equal((await api().post('/api/auth/me/push-token').set(alice.auth).send({ token: { $ne: '' } })).status, 400);

  await api().post('/api/auth/me/push-token').set(alice.auth).send({ token: EXPO_A });
  await api().post('/api/auth/me/push-token').set(alice.auth).send({ token: EXPO_A });
  assert.deepEqual(await tokensOf(alice), [EXPO_A], 'registering twice keeps one copy');

  // Bob signs in on the same phone.
  await api().post('/api/auth/me/push-token').set(bob.auth).send({ token: EXPO_A });
  assert.deepEqual(await tokensOf(alice), []);
  assert.deepEqual(await tokensOf(bob), [EXPO_A]);

  const me = await api().get('/api/auth/me').set(bob.auth);
  assert.equal(me.body.data.user.fcmTokens, undefined);

  // Alice cannot remove Bob's device: the call only ever touches her own list.
  await api().delete('/api/auth/me/push-token').set(alice.auth).send({ token: EXPO_A });
  assert.deepEqual(await tokensOf(bob), [EXPO_A]);

  await api().post('/api/auth/logout').set(bob.auth).send({ refreshToken: bob.refreshToken, pushToken: EXPO_A });
  assert.deepEqual(await tokensOf(bob), [], 'signing out stops pushes to that phone');
});

test('order pushes go to the buyer only, respect the switch and drop dead tokens', async () => {
  const [alice, bob, admin] = [await createUser(), await createUser(), await createUser({ role: 'admin' })];
  await api().post('/api/auth/me/push-token').set(alice.auth).send({ token: EXPO_A });
  await api().post('/api/auth/me/push-token').set(bob.auth).send({ token: EXPO_B });

  const order = await placeOrder(alice);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, EXPO_A);
  assert.equal(sent[0].data.orderId, order._id);

  sent = [];
  await api().patch(`/api/orders/${order._id}/status`).set(admin.auth).send({ status: 'confirmed' });
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, EXPO_A, 'never the other customer');
  assert.match(sent[0].body, /confirmed/);

  // Switch off: nothing is sent.
  sent = [];
  await api().patch('/api/auth/me/notification-preferences').set(alice.auth).send({ orderUpdates: false });
  await api().patch(`/api/orders/${order._id}/status`).set(admin.auth).send({ status: 'processing' });
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(sent.length, 0);

  // A token the push service no longer knows is removed.
  await api().patch('/api/auth/me/notification-preferences').set(alice.auth).send({ orderUpdates: true });
  deadTokens = [EXPO_A];
  const result = await notifyUser(alice.id, 'orderUpdates', { title: 't', body: 'b' });
  assert.equal(result.sent, 0);
  assert.deepEqual(await tokensOf(alice), []);

  assert.deepEqual(await notifyUser('aaaaaaaaaaaaaaaaaaaaaaaa', 'orderUpdates', { title: 't', body: 'b' }), { sent: 0 });
  assert.equal(isExpoToken(EXPO_A), true);
  assert.equal(isExpoToken('fcm-raw-token'), false);
});

test('live updates over a real socket reach the owner and nobody else', async () => {
  const [alice, bob, admin] = [await createUser(), await createUser(), await createUser({ role: 'admin' })];
  const order = await placeOrder(alice);

  const open = (token) =>
    new Promise((resolve, reject) => {
      const s = connect(`http://localhost:${port}`, { auth: { token }, transports: ['websocket'], reconnection: false });
      s.on('connect', () => resolve(s));
      s.on('connect_error', reject);
    });

  await assert.rejects(open('not-a-token'), /Invalid token/);
  await assert.rejects(open(undefined), /Authentication required/);

  const [a, b] = [await open(alice.accessToken), await open(bob.accessToken)];
  const got = { alice: [], bob: [], bobRoom: [], bobError: [] };
  a.on('order:updated', (e) => got.alice.push(e));
  b.on('order:updated', (e) => got.bob.push(e));
  b.on('order:status', (e) => got.bobRoom.push(e));
  b.on('order:error', (e) => got.bobError.push(e));

  // Bob tries to follow Alice's order.
  b.emit('join:order', order._id);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(got.bobError.length, 1);

  await api().patch(`/api/orders/${order._id}/status`).set(admin.auth).send({ status: 'confirmed' });
  await new Promise((r) => setTimeout(r, 300));

  assert.equal(got.alice.length, 1);
  assert.equal(got.alice[0].orderId, order._id);
  assert.equal(got.alice[0].orderStatus, 'confirmed');
  assert.equal(got.alice[0].orderNumber, order.orderNumber);
  assert.equal(got.bob.length, 0);
  assert.equal(got.bobRoom.length, 0);

  a.close();
  b.close();
});
