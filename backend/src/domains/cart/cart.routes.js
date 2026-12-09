import { Router } from 'express';
import {
  getCart, addToCart, updateCartItem, removeFromCart,
  saveForLater, clearCart, applyCoupon,
} from './cart.controller.js';
import * as schemas from './cart.validators.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.get('/', getCart);
router.post('/add', validate(schemas.addToCart), addToCart);
router.patch('/items/:itemId', validate(schemas.updateCartItem), updateCartItem);
router.delete('/items/:itemId', validate(schemas.itemParam), removeFromCart);
router.patch('/items/:itemId/save-later', validate(schemas.itemParam), saveForLater);
router.delete('/clear', clearCart);
router.post('/apply-coupon', validate(schemas.applyCoupon), applyCoupon);

export default router;
