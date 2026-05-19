import { Router } from 'express';
import {
  createOrder, getMyOrders, getOrder, cancelOrder,
  getAllOrders, updateOrderStatus, stripeWebhook,
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import express from 'express';

const router = Router();

// Stripe webhook needs raw body
router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

router.use(authenticate);

router.post('/', validate(schemas.createOrder), createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrder);
router.patch('/:id/cancel', cancelOrder);

// Admin
router.get('/', authorize('admin', 'super_admin'), getAllOrders);
router.patch('/:id/status', authorize('admin', 'super_admin'), updateOrderStatus);

export default router;
