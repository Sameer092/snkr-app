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

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: [config.clientUrl, 'http://localhost:8081', 'exp://'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

app.use('/api/orders/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression());

app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: () => config.env === 'test',
}));

app.use('/api', globalLimiter);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background: #0a0a0a; }',
  customSiteTitle: 'SNKR API Docs',
}));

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
