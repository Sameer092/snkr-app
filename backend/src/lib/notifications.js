import admin from 'firebase-admin';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let firebaseApp;

const hasValidFirebaseConfig =
  config.firebase.projectId &&
  config.firebase.privateKey &&
  config.firebase.clientEmail &&
  config.firebase.privateKey.includes('BEGIN');

if (hasValidFirebaseConfig) {
  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        privateKey: config.firebase.privateKey,
        clientEmail: config.firebase.clientEmail,
      }),
    });
    logger.info('Firebase Admin initialized');
  } catch (err) {
    logger.warn('Firebase Admin failed to initialize — push notifications disabled:', err.message);
  }
} else {
  logger.warn('Firebase credentials not configured — push notifications disabled');
}

const ORDER_STATUS_TITLES = {
  confirmed: 'Order confirmed',
  processing: 'Order is being packed',
  shipped: 'Your order is on the way',
  out_for_delivery: 'Out for delivery',
  delivered: 'Order delivered',
  cancelled: 'Order cancelled',
  refunded: 'Refund issued',
};

// The app registers Expo push tokens. Expo's push service forwards them to Apple and Google
// with the credentials stored in the Expo project, so the server needs no key for them.
// Any other token is treated as a raw FCM token and goes through Firebase Admin.
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
export const isExpoToken = (t) => typeof t === 'string' && /^Expo(nent)?PushToken\[.+\]$/.test(t);

const chunk = (list, size) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

export const notificationService = {
  // Replaced in tests so nothing is sent for real.
  fetch: (...args) => globalThis.fetch(...args),

  async sendToDevice(token, payload) {
    return notificationService.sendToMultiple([token], payload);
  },

  // Returns the tokens the push service says are no longer registered, so callers can drop them.
  async sendToMultiple(tokens, payload) {
    if (!tokens?.length) return [];
    const dead = [];

    const expoTokens = tokens.filter(isExpoToken);
    for (const group of chunk(expoTokens, 100)) {
      try {
        const res = await notificationService.fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(
            group.map((to) => ({ to, title: payload.title, body: payload.body, data: payload.data || {}, sound: 'default' })),
          ),
        });
        const json = await res.json();
        (json?.data ?? []).forEach((ticket, i) => {
          if (ticket?.status === 'error' && ticket?.details?.error === 'DeviceNotRegistered') dead.push(group[i]);
        });
      } catch (err) {
        logger.error(`Expo push send error: ${err.message}`);
      }
    }

    const fcmTokens = tokens.filter((t) => !isExpoToken(t));
    if (firebaseApp && fcmTokens.length) {
      for (const group of chunk(fcmTokens, 500)) {
        try {
          const res = await admin.messaging().sendEachForMulticast({
            tokens: group,
            notification: { title: payload.title, body: payload.body },
            data: payload.data || {},
          });
          res.responses.forEach((r, i) => {
            if (r.error?.code === 'messaging/registration-token-not-registered') dead.push(group[i]);
          });
        } catch (err) {
          logger.error(`FCM multicast error: ${err.message}`);
        }
      }
    }

    return dead;
  },

  async sendToTopic(topic, payload) {
    if (!firebaseApp) return;
    try {
      await admin.messaging().send({
        topic,
        notification: { title: payload.title, body: payload.body },
        data: payload.data || {},
      });
    } catch (err) {
      logger.error(`FCM topic send error for ${topic}:`, err.message);
    }
  },

  templates: {
    orderStatus: (orderNumber, status) => ({
      title: ORDER_STATUS_TITLES[status] ?? 'Order update',
      body: `Order #${orderNumber} is now ${String(status).replace(/_/g, ' ')}.`,
      data: { type: 'order_update', orderNumber, status },
    }),
    orderConfirmed: (orderNumber) => ({
      title: 'Order Confirmed! 🎉',
      body: `Your order #${orderNumber} has been confirmed and is being processed.`,
      data: { type: 'order_update', orderNumber },
    }),
    orderShipped: (orderNumber, carrier) => ({
      title: 'Your order is on the way! 🚚',
      body: `Order #${orderNumber} has been shipped via ${carrier}.`,
      data: { type: 'order_shipped', orderNumber },
    }),
    flashSale: (discount) => ({
      title: `🔥 Flash Sale — ${discount}% OFF`,
      body: 'Limited time offer! Shop exclusive deals before they\'re gone.',
      data: { type: 'flash_sale' },
    }),
    newArrival: (productName) => ({
      title: 'Just Dropped 👟',
      body: `${productName} is now available. Get yours before it sells out.`,
      data: { type: 'new_arrival' },
    }),
  },
};

// Sends one push to every device of a user, if they have that kind of notification switched on.
// `kind` is a key of notificationPreferences (orderUpdates, promotions, newArrivals, priceDrops).
// Never throws: a push problem must not fail the request that caused it.
export const notifyUser = async (userId, kind, payload) => {
  try {
    const { User } = await import('../domains/auth/auth.model.js');
    const user = await User.findById(userId).select('fcmTokens notificationPreferences');
    if (!user?.fcmTokens?.length) return { sent: 0 };
    if (user.notificationPreferences?.[kind] === false) return { sent: 0, skipped: 'preference' };

    const dead = await notificationService.sendToMultiple(user.fcmTokens, payload);
    if (dead.length) await User.updateOne({ _id: user._id }, { $pull: { fcmTokens: { $in: dead } } });
    return { sent: user.fcmTokens.length - dead.length };
  } catch (err) {
    logger.error(`notifyUser failed: ${err.message}`);
    return { sent: 0 };
  }
};
