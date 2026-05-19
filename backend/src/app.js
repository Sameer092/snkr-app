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
import routes from './routes/index.js';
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

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: [config.clientUrl, 'http://localhost:8081', 'exp://'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

// Body parsing — webhook needs raw body, must be before express.json()
app.use('/api/orders/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression());

// Logging
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: () => config.env === 'test',
}));

// Rate limiting
app.use('/api', globalLimiter);

// API docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background: #0a0a0a; }',
  customSiteTitle: 'SNKR API Docs',
}));

// Routes
app.use('/api', routes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export { app, httpServer, io };
