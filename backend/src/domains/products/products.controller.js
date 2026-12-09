import { Product } from './products.model.js';
import { redis } from '../../lib/redis.js';
import { imageService } from '../../lib/images.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { NotFoundError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const CACHE_TTL = 300;

const buildProductQuery = (query) => {
  const filter = { isActive: true };

  // The validator has already turned comma lists into string arrays and prices into numbers.
  if (query.brand?.length) filter.brand = { $in: query.brand };
  if (query.category?.length) filter.category = { $in: query.category };
  if (query.gender?.length) filter.gender = { $in: query.gender };
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }
  if (query.sizes?.length) {
    filter.availableSizes = { $in: query.sizes };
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
  const { page, limit, sortBy, ...filters } = req.query;
  const skip = (page - 1) * limit;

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
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const pagination = {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
    hasNext: skip + products.length < total,
    hasPrev: page > 1,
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

  // Fire and forget, but never let a failed counter update become an unhandled rejection.
  Product.updateOne({ _id: product._id }, { $inc: { viewCount: 1 } }).catch(() => {});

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
  const { q, page, limit, sortBy, ...filters } = req.query;
  if (!q) return ApiResponse.paginated(res, [], { page, limit, total: 0, pages: 0 });

  // Brand, category and the other filters apply to search results too.
  const filter = buildProductQuery({ ...filters, search: q });
  const skip = (page - 1) * limit;
  const sort = sortBy === 'newest' ? { score: { $meta: 'textScore' } } : buildSortQuery(sortBy);

  const [products, total] = await Promise.all([
    Product.find(filter, { score: { $meta: 'textScore' } })
      .select('-reviews -__v')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  ApiResponse.paginated(res, products, { page, limit, total, pages: Math.ceil(total / limit) });
});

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
  const product = await Product.findById(req.params.id);
  if (!product) throw new NotFoundError('Product not found');

  // save() instead of findByIdAndUpdate so the slug, total stock and size list stay in step.
  product.set(req.body);
  await product.save();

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
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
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
