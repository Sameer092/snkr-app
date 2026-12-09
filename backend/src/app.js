import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import swaggerUi from 'swagger-ui-express';

import { globalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './domains/auth/auth.routes.js';
import productRoutes from './domains/products/products.routes.js';
import cartRoutes from './domains/cart/cart.routes.js';
import orderRoutes from './domains/orders/orders.routes.js';
import wishlistRoutes from './domains/wishlist/wishlist.routes.js';
import { initOrderSocket } from './sockets/orderSocket.js';
import { logger } from './utils/logger.js';
import { config } from './config/index.js';
import { swaggerSpec } from './docs/swagger.js';

const app = express();
const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: { origin: config.clientUrl, credentials: true },
  transports: ['websocket', 'polling'],
});

initOrderSocket(io);
app.set('io', io);

// Behind a load balancer the client address is in X-Forwarded-For. Without this the
// rate limiters would count every user as one IP.
if (config.trustProxy) app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');

const isProduction = config.env === 'production';

// Swagger UI needs inline scripts, so the CSP is relaxed only outside production.
app.use(helmet({ contentSecurityPolicy: isProduction ? undefined : false }));
app.use(cors({
  origin: [config.clientUrl],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

// Stripe signs the raw bytes, so this route must not go through the JSON parser.
app.use('/api/orders/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());
app.use(compression());

app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: () => config.env === 'test',
}));

app.use('/api', globalLimiter);

if (!isProduction) {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { background: #0a0a0a; }',
    customSiteTitle: 'SNKR API Docs',
  }));
}

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

app.use(notFound);
app.use(errorHandler);

export { app, httpServer, io };
