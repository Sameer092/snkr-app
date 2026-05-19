import { Product } from '../models/Product.js';
import { redis } from '../config/redis.js';
import { imageService } from '../services/imageService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { NotFoundError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const CACHE_TTL = 300;

const buildProductQuery = (query) => {
  const filter = { isActive: true };

  if (query.brand) filter.brand = { $in: query.brand.split(',') };
  if (query.category) filter.category = { $in: query.category.split(',') };
  if (query.gender) filter.gender = { $in: query.gender.split(',') };
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }
  if (query.sizes) {
    filter.availableSizes = { $in: query.sizes.split(',') };
  }
  if (query.isFeatured === 'true') filter.isFeatured = true;
  if (query.isLimited === 'true') filter.isLimitedEdition = true;
  if (query.search) {
    filter.$text = { $search: query.search };
  }

  return filter;
};

const buildSortQuery = (sortBy) => {
  const sorts = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    popular: { soldCount: -1 },
    rating: { ratingsAverage: -1 },
    featured: { isFeatured: -1, createdAt: -1 },
  };
  return sorts[sortBy] || sorts.newest;
};

export const getProducts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, sortBy = 'newest', ...filters } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const cacheKey = `products:${JSON.stringify({ page, limit, sortBy, ...filters })}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return ApiResponse.paginated(res, cached.data, cached.pagination);
  }

  const filter = buildProductQuery(filters);
  const sort = buildSortQuery(sortBy);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select('-reviews -__v')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Product.countDocuments(filter),
  ]);

  const pagination = {
    page: Number(page),
    limit: Number(limit),
    total,
    pages: Math.ceil(total / Number(limit)),
    hasNext: skip + products.length < total,
    hasPrev: Number(page) > 1,
  };

  await redis.set(cacheKey, { data: products, pagination }, CACHE_TTL);
  ApiResponse.paginated(res, products, pagination);
});

export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const cacheKey = `product:${id}`;
  const cached = await redis.get(cacheKey);
  if (cached) return ApiResponse.success(res, { product: cached });

  const product = await Product.findOne({
    $or: [{ _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }, { slug: id }],
    isActive: true,
  }).populate('reviews.user', 'name avatar');

  if (!product) throw new NotFoundError('Product not found');

  // Increment view count without blocking response
  Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } }).exec();

  await redis.set(cacheKey, product, CACHE_TTL);
  ApiResponse.success(res, { product });
});

export const getFeaturedProducts = asyncHandler(async (_req, res) => {
  const cacheKey = 'products:featured';
  const cached = await redis.get(cacheKey);
  if (cached) return ApiResponse.success(res, { products: cached });

  const products = await Product.find({ isFeatured: true, isActive: true })
    .select('-reviews -__v')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  await redis.set(cacheKey, products, CACHE_TTL);
  ApiResponse.success(res, { products });
});

export const getTrendingProducts = asyncHandler(async (_req, res) => {
  const cacheKey = 'products:trending';
  const cached = await redis.get(cacheKey);
  if (cached) return ApiResponse.success(res, { products: cached });

  const products = await Product.find({ isActive: true })
    .select('-reviews -__v')
    .sort({ soldCount: -1, viewCount: -1 })
    .limit(12)
    .lean();

  await redis.set(cacheKey, products, CACHE_TTL);
  ApiResponse.success(res, { products });
});

export const getNewArrivals = asyncHandler(async (_req, res) => {
  const products = await Product.find({ isActive: true })
    .select('-reviews -__v')
    .sort({ createdAt: -1 })
    .limit(12)
    .lean();

  ApiResponse.success(res, { products });
});

export const searchProducts = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20 } = req.query;
  if (!q?.trim()) return ApiResponse.success(res, { products: [], total: 0 });

  const skip = (Number(page) - 1) * Number(limit);

  const [products, total] = await Promise.all([
    Product.find({ $text: { $search: q }, isActive: true }, { score: { $meta: 'textScore' } })
      .select('-reviews -__v')
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Product.countDocuments({ $text: { $search: q }, isActive: true }),
  ]);

  ApiResponse.paginated(res, products, {
    page: Number(page),
    limit: Number(limit),
    total,
    pages: Math.ceil(total / Number(limit)),
  });
});

// Admin controllers
export const createProduct = asyncHandler(async (req, res) => {
  const productData = req.body;

  if (req.files?.length) {
    const uploaded = await imageService.uploadMany(req.files, 'products');
    productData.images = uploaded.map((img, i) => ({ ...img, isPrimary: i === 0 }));
  }

  const product = await Product.create(productData);
  await redis.flushPattern('products:*');

  ApiResponse.created(res, { product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new NotFoundError('Product not found');

  await redis.del(`product:${req.params.id}`);
  await redis.flushPattern('products:*');

  ApiResponse.success(res, { product }, 'Product updated');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!product) throw new NotFoundError('Product not found');

  await redis.del(`product:${req.params.id}`);
  await redis.flushPattern('products:*');

  ApiResponse.success(res, null, 'Product deleted');
});

export const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new NotFoundError('Product not found');

  const existingReview = product.reviews.find(
    (r) => r.user.toString() === req.user._id.toString(),
  );
  if (existingReview) {
    existingReview.rating = rating;
    existingReview.comment = comment;
  } else {
    product.reviews.push({ user: req.user._id, rating, comment });
  }

  await product.save();
  await redis.del(`product:${req.params.id}`);

  ApiResponse.success(res, { reviews: product.reviews });
});
