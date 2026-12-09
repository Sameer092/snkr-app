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

  // The cache is an optimisation. If Redis is down or not connected, requests still succeed.
  async set(key, value, ttlSeconds) {
    try {
      const opts = ttlSeconds ? { EX: ttlSeconds } : {};
      return await this.client.set(key, JSON.stringify(value), opts);
    } catch {
      return null;
    }
  }

  async del(key) {
    try {
      return await this.client.del(key);
    } catch {
      return 0;
    }
  }

  async flushPattern(pattern) {
    try {
      // SCAN instead of KEYS so a large keyspace does not block Redis.
      const keys = [];
      for await (const key of this.client.scanIterator({ MATCH: pattern, COUNT: 100 })) keys.push(key);
      if (keys.length > 0) await this.client.del(keys);
    } catch {
      /* cache entries expire on their own */
    }
  }

  getClient() {
    return this.client;
  }
}

export const redis = new RedisClient();
