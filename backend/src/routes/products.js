import { Router } from 'express';
import {
  getProducts, getProduct, getFeaturedProducts, getTrendingProducts,
  getNewArrivals, searchProducts, createProduct, updateProduct,
  deleteProduct, addReview,
} from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/trending', getTrendingProducts);
router.get('/new-arrivals', getNewArrivals);
router.get('/search', searchProducts);
router.get('/:id', getProduct);
router.post('/:id/reviews', authenticate, addReview);

// Admin
router.post('/', authenticate, authorize('admin', 'super_admin'), upload.array('images', 10), createProduct);
router.put('/:id', authenticate, authorize('admin', 'super_admin'), updateProduct);
router.delete('/:id', authenticate, authorize('admin', 'super_admin'), deleteProduct);

export default router;
