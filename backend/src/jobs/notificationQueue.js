import { Queue, Worker } from 'bullmq';
import { notificationService } from '../lib/notifications.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

const connection = { host: config.redis.host, port: config.redis.port, password: config.redis.password };

export const notificationQueue = new Queue('notifications', { connection });

export const startNotificationWorker = () => {
  const worker = new Worker(
    'notifications',
    async (job) => {
      const { type, tokens, topic, payload } = job.data;
      if (type === 'multicast' && tokens?.length) {
        await notificationService.sendToMultiple(tokens, payload);
      } else if (type === 'topic' && topic) {
        await notificationService.sendToTopic(topic, payload);
      }
    },
    { connection, concurrency: 3 },
  );

  worker.on('completed', (job) => logger.info(`Notification job ${job.id} completed`));
  worker.on('failed', (job, err) => logger.error(`Notification job ${job?.id} failed:`, err.message));

  return worker;
};
