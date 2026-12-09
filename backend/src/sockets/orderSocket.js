import { logger } from '../utils/logger.js';
import { tokenService } from '../lib/tokens.js';
import { Order } from '../domains/orders/orders.model.js';

const STAFF = ['admin', 'super_admin'];
const isObjectId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v);

// A user may follow an order only if it is theirs; staff may follow any order.
export const canJoinOrder = async ({ userId, role }, orderId) => {
  if (!isObjectId(orderId)) return false;
  if (STAFF.includes(role)) return true;
  return Boolean(await Order.exists({ _id: orderId, user: userId }));
};

export const initOrderSocket = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = tokenService.verifyAccessToken(token);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (user: ${socket.userId})`);

    socket.join(`user:${socket.userId}`);

    socket.on('join:order', async (orderId) => {
      try {
        const allowed = await canJoinOrder({ userId: socket.userId, role: socket.userRole }, orderId);
        if (allowed) socket.join(`order:${orderId}`);
        else socket.emit('order:error', { orderId, message: 'Not allowed' });
      } catch (err) {
        logger.error(`join:order failed: ${err.message}`);
      }
    });

    socket.on('leave:order', (orderId) => {
      if (isObjectId(orderId)) socket.leave(`order:${orderId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};

export const emitOrderUpdate = (io, userId, orderId, data) => {
  io.to(`user:${userId}`).emit('order:updated', { orderId, ...data });
  io.to(`order:${orderId}`).emit('order:status', data);
};
