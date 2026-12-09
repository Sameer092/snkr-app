import { Router } from 'express';
import {
  createOrder, getMyOrders, getOrder, cancelOrder,
  getAllOrders, updateOrderStatus, stripeWebhook,
} from './orders.controller.js';
import * as schemas from './orders.validators.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
const admin = authorize('admin', 'super_admin');

// The raw body parser for this route is mounted in app.js, before express.json().
router.post('/webhook', stripeWebhook);

router.use(authenticate);

router.post('/', validate(schemas.createOrder), createOrder);
router.get('/my-orders', validate(schemas.myOrders), getMyOrders);
router.get('/', admin, validate(schemas.allOrders), getAllOrders);
router.get('/:id', validate(schemas.orderParam), getOrder);
router.patch('/:id/cancel', validate(schemas.cancelOrder), cancelOrder);
router.patch('/:id/status', admin, validate(schemas.updateOrderStatus), updateOrderStatus);

export default router;
