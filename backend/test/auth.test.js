import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, reset, api, createUser } from './helpers.js';
import { User } from '../src/domains/auth/auth.model.js';
import { tokenService } from '../src/lib/tokens.js';

before(start);
after(stop);
beforeEach(reset);

test('register returns tokens and never returns secrets', async () => {
  const res = await api().post('/api/auth/register').send({ name: 'Ann', email: 'Ann@Example.com', password: 'Passw0rd1' });
  assert.equal(res.status, 201);
  const { user, accessToken, refreshToken } = res.body.data;
  assert.ok(accessToken && refreshToken);
  assert.equal(user.email, 'ann@example.com');
  for (const field of ['password', 'refreshTokens', 'passwordResetToken', 'stripeCustomerId', 'fcmTokens']) {
    assert.equal(user[field], undefined, `${field} must not be returned`);
  }
});

test('register refuses a weak password, a duplicate email and extra fields', async () => {
  const weak = await api().post('/api/auth/register').send({ name: 'Ann', email: 'a@example.com', password: 'password' });
  assert.equal(weak.status, 400);

  const existing = await createUser();
  const dup = await api().post('/api/auth/register').send({ name: 'Ann', email: existing.email.toUpperCase(), password: 'Passw0rd1' });
  assert.equal(dup.status, 409);

  // Mass assignment: a caller must not be able to make themselves an admin.
  const admin = await api().post('/api/auth/register').send({ name: 'Eve', email: 'eve@example.com', password: 'Passw0rd1', role: 'admin' });
  assert.equal(admin.status, 400);
  assert.equal(await User.countDocuments({ role: 'admin' }), 0);
});

test('login refuses a wrong password and operator objects', async () => {
  const u = await createUser();
  const wrong = await api().post('/api/auth/login').send({ email: u.email, password: 'nope12345' });
  assert.equal(wrong.status, 401);

  const injected = await api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
  assert.equal(injected.status, 400);
});

test('protected routes refuse missing, malformed and unsigned tokens', async () => {
  assert.equal((await api().get('/api/auth/me')).status, 401);
  assert.equal((await api().get('/api/auth/me').set('Authorization', 'Bearer nonsense')).status, 401);

  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const u = await createUser();
  const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ userId: u.id, role: 'admin' })}.`;
  assert.equal((await api().get('/api/auth/me').set('Authorization', `Bearer ${unsigned}`)).status, 401);

  // A refresh token is signed with a different secret and must not work as an access token.
  assert.equal((await api().get('/api/auth/me').set('Authorization', `Bearer ${u.refreshToken}`)).status, 401);
});

test('refresh tokens are stored hashed, rotate, and the old one stops working', async () => {
  const u = await createUser();
  const stored = await User.findById(u.id).select('+refreshTokens');
  assert.deepEqual(stored.refreshTokens, [tokenService.hashToken(u.refreshToken)]);

  const first = await api().post('/api/auth/refresh-token').send({ refreshToken: u.refreshToken });
  assert.equal(first.status, 200);
  assert.notEqual(first.body.data.refreshToken, u.refreshToken);

  const replay = await api().post('/api/auth/refresh-token').send({ refreshToken: u.refreshToken });
  assert.equal(replay.status, 401);

  const next = await api().post('/api/auth/refresh-token').send({ refreshToken: first.body.data.refreshToken });
  assert.equal(next.status, 200);
});

test('only the five most recent sessions are kept', async () => {
  const u = await createUser();
  for (let i = 0; i < 6; i += 1) {
    await api().post('/api/auth/login').send({ email: u.email, password: u.password });
  }
  const stored = await User.findById(u.id).select('+refreshTokens');
  assert.equal(stored.refreshTokens.length, 5);
});

test('logout revokes the refresh token', async () => {
  const u = await createUser();
  const out = await api().post('/api/auth/logout').set(u.auth).send({ refreshToken: u.refreshToken });
  assert.equal(out.status, 200);
  const res = await api().post('/api/auth/refresh-token').send({ refreshToken: u.refreshToken });
  assert.equal(res.status, 401);
});

test('forgot-password refuses operator objects and does not reveal which emails exist', async () => {
  const u = await createUser();
  const injected = await api().post('/api/auth/forgot-password').send({ email: { $gt: '' } });
  assert.equal(injected.status, 400);
  const after = await User.findById(u.id).select('+passwordResetToken');
  assert.equal(after.passwordResetToken, undefined);

  const known = await api().post('/api/auth/forgot-password').send({ email: u.email });
  const unknown = await api().post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
  assert.equal(known.status, 200);
  assert.deepEqual(known.body, unknown.body);
});

test('reset-password needs a valid code, enforces the password rule and signs out other sessions', async () => {
  const u = await createUser();
  const token = tokenService.generateRandomToken();
  await User.updateOne({ _id: u.id }, {
    passwordResetToken: tokenService.hashToken(token),
    passwordResetExpires: new Date(Date.now() + 60000),
  });

  const bad = await api().post('/api/auth/reset-password').send({ token: 'f'.repeat(64), password: 'NewPassw0rd' });
  assert.equal(bad.status, 400);
  const weak = await api().post('/api/auth/reset-password').send({ token, password: 'password' });
  assert.equal(weak.status, 400);

  const ok = await api().post('/api/auth/reset-password').send({ token, password: 'NewPassw0rd' });
  assert.equal(ok.status, 200);
  assert.equal((await api().post('/api/auth/login').send({ email: u.email, password: 'NewPassw0rd' })).status, 200);
  assert.equal((await api().post('/api/auth/login').send({ email: u.email, password: u.password })).status, 401);
  assert.equal((await api().post('/api/auth/refresh-token').send({ refreshToken: u.refreshToken })).status, 401);

  // The code works once.
  const again = await api().post('/api/auth/reset-password').send({ token, password: 'Another0ne' });
  assert.equal(again.status, 400);
});

test('profile update changes only name and phone', async () => {
  const u = await createUser();
  const ok = await api().patch('/api/auth/me').set(u.auth).send({ name: 'New Name' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.user.name, 'New Name');

  for (const body of [{ role: 'admin' }, { email: 'x@example.com' }, { name: 'Ok Name', isActive: false }]) {
    const res = await api().patch('/api/auth/me').set(u.auth).send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  const stored = await User.findById(u.id);
  assert.equal(stored.role, 'user');
  assert.equal(stored.email, u.email);
});

test('google sign-in is refused cleanly when it is not configured', async () => {
  const res = await api().post('/api/auth/google').send({ idToken: 'anything' });
  assert.equal(res.status, 503);
});
