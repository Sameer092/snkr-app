import { createClient } from 'redis';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

class RedisClient {
  constructor() {
    this.client = null;
  }

  async connect() {
    this.client = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port,
        reconnectStrategy: (retries) => Math.min(retries * 50, 2000),
      },
      password: config.redis.password || undefined,
    });

    this.client.on('error', (err) => logger.error('Redis error:', err));
    this.client.on('connect', () => logger.info('Redis connected'));
    this.client.on('reconnecting', () => logger.warn('Redis reconnecting...'));

    await this.client.connect();
    return this.client;
  }

  async get(key) {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch {
      return null;
    }
  }

  async set(key, value, ttlSeconds) {
    const opts = ttlSeconds ? { EX: ttlSeconds } : {};
    return this.client.set(key, JSON.stringify(value), opts);
  }

  async del(key) {
    return this.client.del(key);
  }

  async keys(pattern) {
    return this.client.keys(pattern);
  }

  async flushPattern(pattern) {
    const keys = await this.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(keys);
    }
  }

  getClient() {
    return this.client;
  }
}

export const redis = new RedisClient();
