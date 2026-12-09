import { Router } from 'express';
import {
  getProducts, getProduct, getFeaturedProducts, getTrendingProducts,
  getNewArrivals, searchProducts, createProduct, updateProduct,
  deleteProduct, addReview,
} from './products.controller.js';
import * as schemas from './products.validators.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { upload } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimiter.js';

const router = Router();
const admin = [authenticate, authorize('admin', 'super_admin')];

router.get('/', validate(schemas.listProducts), getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/trending', getTrendingProducts);
router.get('/new-arrivals', getNewArrivals);
router.get('/search', validate(schemas.searchProducts), searchProducts);
router.get('/:id', validate(schemas.productParam), getProduct);
router.post('/:id/reviews', authenticate, validate(schemas.addReview), addReview);

router.post('/', ...admin, uploadLimiter, upload.array('images', 10), validate(schemas.createProduct), createProduct);
router.put('/:id', ...admin, validate(schemas.updateProduct), updateProduct);
router.patch('/:id', ...admin, validate(schemas.updateProduct), updateProduct);
router.delete('/:id', ...admin, validate(schemas.deleteProduct), deleteProduct);

export default router;
