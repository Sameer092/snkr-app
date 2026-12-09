import { Router } from 'express';
import express from 'express';
import {
  createOrder, getMyOrders, getOrder, cancelOrder,
  getAllOrders, updateOrderStatus, stripeWebhook,
} from './orders.controller.js';
import * as schemas from './orders.validators.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

router.use(authenticate);

router.post('/', validate(schemas.createOrder), createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrder);
router.patch('/:id/cancel', cancelOrder);

router.get('/', authorize('admin', 'super_admin'), getAllOrders);
router.patch('/:id/status', authorize('admin', 'super_admin'), updateOrderStatus);

export default router;
