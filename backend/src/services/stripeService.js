import Stripe from 'stripe';
import { config } from '../config/index.js';

const stripe = new Stripe(config.stripe.secretKey, { apiVersion: '2024-06-20' });

export const stripeService = {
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
    return stripe.webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
  },
};
