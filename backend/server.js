import { httpServer } from './src/app.js';
import { connectDB } from './src/config/database.js';
import { redis } from './src/config/redis.js';
import { startEmailWorker } from './src/jobs/emailQueue.js';
import { startNotificationWorker } from './src/jobs/notificationQueue.js';
import { logger } from './src/utils/logger.js';
import { config } from './src/config/index.js';

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

const start = async () => {
  await connectDB();
  await redis.connect();

  // Start background job workers
  startEmailWorker();
  startNotificationWorker();

  httpServer.listen(config.port, () => {
    logger.info(`🚀 SNKR API running on port ${config.port} [${config.env}]`);
    logger.info(`📚 API docs: http://localhost:${config.port}/api/docs`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    logger.info(`${signal} received. Graceful shutdown...`);
    httpServer.close(async () => {
      await redis.getClient()?.quit();
      logger.info('Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start();
