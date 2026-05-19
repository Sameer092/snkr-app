import admin from 'firebase-admin';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let firebaseApp;

const hasValidFirebaseConfig =
  config.firebase.projectId &&
  config.firebase.privateKey &&
  config.firebase.clientEmail &&
  config.firebase.privateKey !== 'your_private_key' &&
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

export const notificationService = {
  async sendToDevice(token, payload) {
    if (!firebaseApp) return;
    try {
      await admin.messaging().send({
        token,
        notification: { title: payload.title, body: payload.body },
        data: payload.data || {},
        android: { priority: 'high', notification: { channelId: 'default', sound: 'default' } },
        apns: { payload: { aps: { sound: 'default', badge: 1 } } },
      });
    } catch (err) {
      logger.error(`FCM send error for token ${token}:`, err.message);
    }
  },

  async sendToMultiple(tokens, payload) {
    if (!firebaseApp || !tokens?.length) return;
    const chunks = [];
    for (let i = 0; i < tokens.length; i += 500) {
      chunks.push(tokens.slice(i, i + 500));
    }
    for (const chunk of chunks) {
      try {
        await admin.messaging().sendEachForMulticast({
          tokens: chunk,
          notification: { title: payload.title, body: payload.body },
          data: payload.data || {},
        });
      } catch (err) {
        logger.error('FCM multicast error:', err.message);
      }
    }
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
