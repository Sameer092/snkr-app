import Stripe from 'stripe';
import { config } from '../config/index.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

const client = config.stripe.secretKey
  ? new Stripe(config.stripe.secretKey, { apiVersion: '2024-06-20' })
  : null;

if (!client) logger.warn('Stripe is not configured — card payments disabled');

// Every call goes through this proxy so a missing key gives one clear error
// instead of a crash at import time.
const stripe = new Proxy(
  {},
  {
    get(_target, prop) {
      if (!client) throw new ApiError(503, 'Card payments are not configured');
      return client[prop];
    },
  },
);

export const stripeService = {
  isConfigured: () => Boolean(client),

  async createCustomer(email, name) {
    return stripe.customers.create({ email, name });
  },

  async createPaymentIntent(amount, currency = 'usd', customerId, metadata = {}) {
    return stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency,
      customer: customerId,
      automatic_payment_methods: { enabled: true },
      metadata,
    });
  },

  async confirmPaymentIntent(paymentIntentId) {
    return stripe.paymentIntents.retrieve(paymentIntentId);
  },

  async createRefund(chargeId, amount) {
    const params = { charge: chargeId };
    if (amount) params.amount = Math.round(amount * 100);
    return stripe.refunds.create(params);
  },

  async attachPaymentMethod(customerId, paymentMethodId) {
    return stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
  },

  async listPaymentMethods(customerId) {
    return stripe.paymentMethods.list({ customer: customerId, type: 'card' });
  },

  async createSetupIntent(customerId) {
    return stripe.setupIntents.create({ customer: customerId });
  },

  verifyWebhookSignature(payload, signature) {
    if (!config.stripe.webhookSecret) throw new ApiError(503, 'Stripe webhook is not configured');
    return stripe.webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
  },
};
