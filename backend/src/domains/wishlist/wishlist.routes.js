import { Router } from 'express';
import { getWishlist, toggleWishlist } from './wishlist.controller.js';
import * as schemas from './wishlist.validators.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.use(authenticate);
router.get('/', getWishlist);
router.post('/:productId/toggle', validate(schemas.toggleWishlist), toggleWishlist);

export default router;
