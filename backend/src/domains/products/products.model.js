import mongoose from 'mongoose';
import slugify from 'slugify';

const variantSchema = new mongoose.Schema({
  size: { type: String, required: true },
  colorway: String,
  sku: String,
  stock: { type: Number, default: 0, min: 0 },
  price: { type: Number },
});

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
    images: [{ url: String, publicId: String }],
    helpful: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    brand: { type: String, required: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ['running', 'basketball', 'lifestyle', 'training', 'skate', 'limited', 'collaboration'],
      index: true,
    },
    gender: {
      type: String,
      enum: ['men', 'women', 'unisex', 'kids'],
      default: 'unisex',
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: String,
        alt: String,
        isPrimary: { type: Boolean, default: false },
      },
    ],
    variants: [variantSchema],
    colorways: [
      {
        name: String,
        hex: String,
        images: [String],
      },
    ],
    availableSizes: [String],
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0 },
    saleEndsAt: Date,
    totalStock: { type: Number, default: 0, min: 0 },
    reviews: [reviewSchema],
    ratingsAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingsCount: { type: Number, default: 0 },
    tags: [{ type: String, lowercase: true }],
    styleCode: String,
    releaseDate: Date,
    isLimitedEdition: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    seo: {
      metaTitle: String,
      metaDescription: String,
      keywords: [String],
    },
    soldCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

productSchema.index({ title: 'text', description: 'text', tags: 'text', brand: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ ratingsAverage: -1 });
productSchema.index({ soldCount: -1 });
productSchema.index({ createdAt: -1 });

productSchema.virtual('isOnSale').get(function () {
  return this.salePrice && this.salePrice < this.price && (!this.saleEndsAt || this.saleEndsAt > new Date());
});

productSchema.virtual('discountPercent').get(function () {
  if (!this.isOnSale) return 0;
  return Math.round(((this.price - this.salePrice) / this.price) * 100);
});

productSchema.virtual('effectivePrice').get(function () {
  return this.isOnSale ? this.salePrice : this.price;
});

productSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  if (this.variants?.length) {
    this.totalStock = this.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
    this.availableSizes = [...new Set(this.variants.map((v) => v.size))];
  }
  if (this.isModified('reviews') && this.reviews?.length) {
    const total = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    this.ratingsAverage = parseFloat((total / this.reviews.length).toFixed(1));
    this.ratingsCount = this.reviews.length;
  }
  next();
});

export const Product = mongoose.model('Product', productSchema);
