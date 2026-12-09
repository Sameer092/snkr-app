import { Queue, Worker } from 'bullmq';
import { emailService } from '../lib/email.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

const connection = { host: config.redis.host, port: config.redis.port, password: config.redis.password };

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
