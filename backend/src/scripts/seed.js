import mongoose from 'mongoose';
import slugify from 'slugify';
import { config } from '../config/index.js';
import { Product } from '../domains/products/products.model.js';
import { Coupon } from '../domains/coupons/coupons.model.js';
import { User } from '../domains/auth/auth.model.js';
import { logger } from '../utils/logger.js';

const SIZES = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12'];

const makeVariants = (basePrice) =>
  SIZES.map((size) => ({
    size,
    colorway: 'Default',
    sku: `SKU-${Math.random().toString(36).slice(2, 9).toUpperCase()}`,
    stock: Math.floor(Math.random() * 20) + 5,
    price: basePrice,
  }));

const products = [
  {
    title: 'Air Jordan 1 Retro High OG Chicago',
    description:
      'The iconic Air Jordan 1 returns in its most legendary colorway. Premium leather upper, Nike Air cushioning, and timeless Chicago Bulls colors. A piece of basketball history on your feet.',
    brand: 'Jordan',
    category: 'basketball',
    gender: 'unisex',
    price: 180,
    salePrice: 159,
    saleEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    images: [
      { url: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800', isPrimary: true, alt: 'Jordan 1 Chicago' },
      { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', alt: 'Jordan 1 side' },
      { url: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=800', alt: 'Jordan 1 back' },
    ],
    tags: ['jordan', 'chicago', 'retro', 'basketball', 'iconic'],
    styleCode: '555088-101',
    isFeatured: true,
    isLimitedEdition: false,
    ratingsAverage: 4.9,
    ratingsCount: 1247,
    soldCount: 5430,
  },
  {
    title: 'Nike Air Max 90 Triple White',
    description:
      'Clean, classic, and effortlessly cool. The Air Max 90 in all white pairs with everything. Featuring visible Max Air cushioning and premium materials throughout.',
    brand: 'Nike',
    category: 'lifestyle',
    gender: 'unisex',
    price: 130,
    images: [
      { url: 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=800', isPrimary: true, alt: 'Air Max 90 white' },
      { url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800', alt: 'Air Max 90 detail' },
    ],
    tags: ['nike', 'airmax', 'white', 'classic', 'minimalist'],
    styleCode: 'CN8490-100',
    isFeatured: true,
    ratingsAverage: 4.7,
    ratingsCount: 892,
    soldCount: 3200,
  },
  {
    title: 'Adidas Yeezy Boost 350 V2 Zebra',
    description:
      'Kanye West\'s most coveted silhouette in the iconic Zebra colorway. Primeknit upper with SPLY-350 branding and full-length Boost cushioning for unmatched comfort.',
    brand: 'Yeezy',
    category: 'limited',
    gender: 'unisex',
    price: 240,
    images: [
      { url: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800', isPrimary: true, alt: 'Yeezy Zebra' },
      { url: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800', alt: 'Yeezy side' },
    ],
    tags: ['yeezy', 'kanye', 'zebra', 'boost', 'limited'],
    styleCode: 'CP9654',
    isFeatured: true,
    isLimitedEdition: true,
    ratingsAverage: 4.8,
    ratingsCount: 654,
    soldCount: 1890,
  },
  {
    title: 'Nike Dunk Low Panda',
    description:
      'The Panda Dunk - the most hyped sneaker of the decade. Black and white leather, perforated toe box, and that unmistakable Dunk silhouette.',
    brand: 'Nike',
    category: 'lifestyle',
    gender: 'unisex',
    price: 110,
    salePrice: 95,
    saleEndsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    images: [
      { url: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800', isPrimary: true, alt: 'Dunk Low Panda' },
      { url: 'https://images.unsplash.com/photo-1542219550-37153d387c27?w=800', alt: 'Dunk detail' },
    ],
    tags: ['nike', 'dunk', 'panda', 'lifestyle', 'streetwear'],
    styleCode: 'DD1391-100',
    isFeatured: true,
    ratingsAverage: 4.6,
    ratingsCount: 2103,
    soldCount: 8740,
  },
  {
    title: 'New Balance 550 White Green',
    description:
      'A 90s basketball icon reborn for today. The 550 features a clean leather upper with mesh underlays and a low-profile retro silhouette.',
    brand: 'New Balance',
    category: 'lifestyle',
    gender: 'unisex',
    price: 110,
    images: [
      { url: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=800', isPrimary: true, alt: 'NB 550' },
      { url: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=800', alt: 'NB 550 side' },
    ],
    tags: ['new balance', '550', 'retro', 'lifestyle'],
    styleCode: 'BB550WT1',
    isFeatured: false,
    ratingsAverage: 4.5,
    ratingsCount: 543,
    soldCount: 1820,
  },
  {
    title: 'Air Jordan 4 Retro Bred',
    description:
      'The Bred 4s are an undeniable classic. Black nubuck upper, red Jumpman, and visible Air cushioning. A grail piece for any collection.',
    brand: 'Jordan',
    category: 'basketball',
    gender: 'unisex',
    price: 220,
    images: [
      { url: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800', isPrimary: true, alt: 'Jordan 4 Bred' },
    ],
    tags: ['jordan', 'bred', 'retro', 'basketball'],
    styleCode: '308497-060',
    isFeatured: true,
    isLimitedEdition: true,
    ratingsAverage: 4.9,
    ratingsCount: 876,
    soldCount: 2340,
  },
  {
    title: 'Nike Air Force 1 Low Triple White',
    description:
      'The most iconic sneaker ever made. Forty years of culture in a clean, all-white silhouette. Tumbled leather upper and that classic Air sole.',
    brand: 'Nike',
    category: 'lifestyle',
    gender: 'unisex',
    price: 110,
    images: [
      { url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800', isPrimary: true, alt: 'AF1 White' },
      { url: 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=800', alt: 'AF1 detail' },
    ],
    tags: ['nike', 'airforce', 'white', 'classic'],
    styleCode: '315122-111',
    isFeatured: true,
    ratingsAverage: 4.8,
    ratingsCount: 5234,
    soldCount: 15600,
  },
  {
    title: 'Adidas Samba OG Black White',
    description:
      'The Samba is having a moment. Suede toe overlay, T-toe construction, and that vintage gum sole. The terrace classic redefined for 2024.',
    brand: 'Adidas',
    category: 'lifestyle',
    gender: 'unisex',
    price: 100,
    images: [
      { url: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=800', isPrimary: true, alt: 'Samba OG' },
    ],
    tags: ['adidas', 'samba', 'retro', 'terrace'],
    styleCode: 'B75807',
    isFeatured: false,
    ratingsAverage: 4.7,
    ratingsCount: 1340,
    soldCount: 4200,
  },
  {
    title: 'Nike Pegasus 40 Triple Black',
    description:
      'The workhorse runner that just keeps getting better. Responsive Nike React foam, breathable mesh upper, and a smooth ride from heel strike to toe-off.',
    brand: 'Nike',
    category: 'running',
    gender: 'men',
    price: 130,
    images: [
      { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', isPrimary: true, alt: 'Pegasus 40' },
    ],
    tags: ['nike', 'running', 'pegasus', 'performance'],
    styleCode: 'DV3853-002',
    isFeatured: false,
    ratingsAverage: 4.6,
    ratingsCount: 1872,
    soldCount: 6100,
  },
  {
    title: 'Hoka Clifton 9 Cloudless',
    description:
      'Maximum cushion, minimum weight. The Clifton 9 features an updated foam compound and a more refined fit. Like running on clouds.',
    brand: 'Hoka',
    category: 'running',
    gender: 'unisex',
    price: 145,
    images: [
      { url: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800', isPrimary: true, alt: 'Hoka Clifton' },
    ],
    tags: ['hoka', 'running', 'cushion', 'marathon'],
    styleCode: '1127895',
    isFeatured: false,
    ratingsAverage: 4.7,
    ratingsCount: 982,
    soldCount: 2890,
  },
  {
    title: 'Converse Chuck 70 High Black',
    description:
      'The premium Chuck Taylor. Heavier canvas, cushioned insole, vintage details. The high-top that started it all, perfected.',
    brand: 'Converse',
    category: 'lifestyle',
    gender: 'unisex',
    price: 85,
    salePrice: 65,
    saleEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    images: [
      { url: 'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800', isPrimary: true, alt: 'Chuck 70' },
    ],
    tags: ['converse', 'chuck', 'classic', 'high-top'],
    styleCode: '162050C',
    isFeatured: false,
    ratingsAverage: 4.5,
    ratingsCount: 643,
    soldCount: 2100,
  },
  {
    title: 'Vans Old Skool Black White',
    description:
      'The original side-stripe shoe. Durable canvas and suede upper, signature waffle outsole, and the timeless skate silhouette.',
    brand: 'Vans',
    category: 'skate',
    gender: 'unisex',
    price: 70,
    images: [
      { url: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800', isPrimary: true, alt: 'Vans Old Skool' },
    ],
    tags: ['vans', 'skate', 'classic', 'old skool'],
    styleCode: 'VN000D3HY28',
    isFeatured: false,
    ratingsAverage: 4.6,
    ratingsCount: 1521,
    soldCount: 5800,
  },
  {
    title: 'Puma Suede Classic Red',
    description:
      'A 1968 icon that defined hip-hop street style. Soft suede upper, formstrip branding, and that unmistakable retro silhouette.',
    brand: 'Puma',
    category: 'lifestyle',
    gender: 'unisex',
    price: 75,
    images: [
      { url: 'https://images.unsplash.com/photo-1612821745127-53855be51e87?w=800', isPrimary: true, alt: 'Puma Suede' },
    ],
    tags: ['puma', 'suede', 'classic', 'retro'],
    styleCode: '352634-05',
    isFeatured: false,
    ratingsAverage: 4.4,
    ratingsCount: 412,
    soldCount: 1340,
  },
  {
    title: 'Asics Gel-Kayano 14 Cream',
    description:
      'The Y2K runner everyone\'s talking about. GEL cushioning technology, mesh and synthetic upper, and that chunky 2000s silhouette.',
    brand: 'Asics',
    category: 'lifestyle',
    gender: 'unisex',
    price: 160,
    images: [
      { url: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800', isPrimary: true, alt: 'Asics Kayano' },
    ],
    tags: ['asics', 'kayano', 'y2k', 'chunky'],
    styleCode: '1203A412',
    isFeatured: true,
    ratingsAverage: 4.7,
    ratingsCount: 723,
    soldCount: 1980,
  },
  {
    title: 'On Cloudmonster Eclipse Black',
    description:
      'Maximum CloudTec, maximum energy return. Engineered for long runs and easy days. The most cushioned On shoe ever made.',
    brand: 'On Running',
    category: 'running',
    gender: 'unisex',
    price: 170,
    images: [
      { url: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=800', isPrimary: true, alt: 'On Cloudmonster' },
    ],
    tags: ['on running', 'cloudmonster', 'performance', 'cushion'],
    styleCode: '61.98270',
    isFeatured: false,
    ratingsAverage: 4.6,
    ratingsCount: 534,
    soldCount: 1620,
  },
];

const coupons = [
  {
    code: 'WELCOME10',
    description: '10% off your first order',
    type: 'percentage',
    value: 10,
    minOrderAmount: 50,
    maxDiscount: 50,
    usageLimit: 1000,
    usedCount: 0,
    expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    isActive: true,
  },
  {
    code: 'SNKR25',
    description: '$25 off orders over $200',
    type: 'fixed',
    value: 25,
    minOrderAmount: 200,
    usageLimit: 500,
    usedCount: 0,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    isActive: true,
  },
];

async function seed() {
  // This script wipes products and coupons. It must never run against a live database.
  if (config.env === 'production') {
    logger.error('Refusing to seed: NODE_ENV is production.');
    process.exit(1);
  }

  try {
    await mongoose.connect(config.mongo.uri);
    logger.info('🌱 Connected to MongoDB for seeding');

    await Product.deleteMany({});
    logger.info('🗑️  Cleared existing products');

    await Coupon.deleteMany({});
    logger.info('🗑️  Cleared existing coupons');

    const productsWithVariants = products.map((p) => {
      const variants = makeVariants(p.price);
      return {
        ...p,
        slug: slugify(p.title, { lower: true, strict: true }),
        variants,
        totalStock: variants.reduce((acc, v) => acc + v.stock, 0),
        availableSizes: [...new Set(variants.map((v) => v.size))],
      };
    });

    const created = await Product.insertMany(productsWithVariants);
    logger.info(`✅ Inserted ${created.length} products`);

    const createdCoupons = await Coupon.insertMany(coupons);
    logger.info(`✅ Inserted ${createdCoupons.length} coupons`);

    // Admin user (uses User.create to trigger bcrypt pre-save hook)
    const ADMIN_EMAIL = 'admin@snkr.app';
    const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin1234';
    await User.deleteOne({ email: ADMIN_EMAIL });
    await User.create({
      name: 'SNKR Admin',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      isEmailVerified: true,
    });
    logger.info(
      process.env.SEED_ADMIN_PASSWORD
        ? `✅ Created admin user: ${ADMIN_EMAIL} (password from SEED_ADMIN_PASSWORD)`
        : `✅ Created admin user: ${ADMIN_EMAIL} / Admin1234 (development default)`,
    );

    logger.info('🎉 Seeding complete!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
