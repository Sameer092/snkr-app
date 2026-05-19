import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { emailService } from '../services/emailService.js';
import { logger } from '../utils/logger.js';

const connection = { host: process.env.REDIS_HOST || 'localhost', port: parseInt(process.env.REDIS_PORT || '6379') };

export const emailQueue = new Queue('emails', { connection });

export const startEmailWorker = () => {
  const worker = new Worker(
    'emails',
    async (job) => {
      const { type, to, data } = job.data;
      switch (type) {
        case 'welcome':
          await emailService.sendWelcome(to, data.name);
          break;
        case 'order_confirmation':
          await emailService.sendOrderConfirmation(to, data.orderNumber, data.items, data.total);
          break;
        case 'password_reset':
          await emailService.sendPasswordReset(to, data.resetUrl);
          break;
        default:
          logger.warn(`Unknown email type: ${type}`);
      }
    },
    { connection, concurrency: 5 },
  );

  worker.on('completed', (job) => logger.info(`Email job ${job.id} completed`));
  worker.on('failed', (job, err) => logger.error(`Email job ${job?.id} failed:`, err.message));

  return worker;
};
