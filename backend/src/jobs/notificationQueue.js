import { Queue, Worker } from 'bullmq';
import { notificationService } from '../services/notificationService.js';
import { logger } from '../utils/logger.js';

const connection = { host: process.env.REDIS_HOST || 'localhost', port: parseInt(process.env.REDIS_PORT || '6379') };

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
