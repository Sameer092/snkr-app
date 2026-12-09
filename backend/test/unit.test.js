import { test } from 'node:test';
import assert from 'node:assert/strict';
import './helpers.js';

const { loadConfig, optional } = await import('../src/config/index.js');
const { escapeHtml, templates } = await import('../src/lib/email.js');

const secrets = { JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40) };

test('config: JWT secrets are required, long enough and different', () => {
  assert.throws(() => loadConfig({}), /JWT_ACCESS_SECRET is required/);
  assert.throws(() => loadConfig({ ...secrets, JWT_ACCESS_SECRET: 'short' }), /at least 32/);
  assert.throws(() => loadConfig({ JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'a'.repeat(40) }), /must be different/);
  assert.equal(loadConfig(secrets).port, 5001);
});

test('config: template secrets are refused in production only', () => {
  const template = {
    JWT_ACCESS_SECRET: 'your_super_secret_access_key_change_in_production',
    JWT_REFRESH_SECRET: 'your_super_secret_refresh_key_change_in_production',
  };
  assert.throws(() => loadConfig({ ...template, NODE_ENV: 'production' }), /placeholder/);
  assert.equal(loadConfig({ ...template, NODE_ENV: 'test' }).env, 'test');
});

test('config: template values for optional services count as not set', () => {
  assert.equal(optional('sk_test_your_stripe_key'), undefined);
  assert.equal(optional('your_api_key'), undefined);
  assert.equal(optional(''), undefined);
  assert.equal(optional('sk_test_51Abc'), 'sk_test_51Abc');
  const cfg = loadConfig({ ...secrets, STRIPE_SECRET_KEY: 'sk_test_your_key', RESEND_API_KEY: 're_real' });
  assert.equal(cfg.stripe.secretKey, undefined);
  assert.equal(cfg.resend.apiKey, 're_real');
});

test('email templates escape user-controlled text', () => {
  assert.equal(escapeHtml('<b>"x" & \'y\'</b>'), '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');
  const html = templates.welcome('<img src=x onerror=alert(1)>').html;
  assert.ok(!html.includes('<img'));
  const order = templates.orderConfirmation('SNK-1', [{ title: '<script>', size: '9', quantity: 1, totalPrice: 10 }], 10).html;
  assert.ok(!order.includes('<script>'));
});
