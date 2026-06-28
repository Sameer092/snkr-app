export const API_BASE_URL = __DEV__
  ? 'http://localhost:5001/api'
  : 'https://api.sneakers.app/api';

export const BRANDS = [
  'Nike', 'Adidas', 'Jordan', 'New Balance', 'Puma',
  'Reebok', 'Converse', 'Vans', 'Asics', 'Saucony',
  'Brooks', 'On Running', 'Hoka', 'Salomon', 'Yeezy',
];

export const CATEGORIES = [
  { id: 'running', label: 'Running' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'training', label: 'Training' },
  { id: 'skate', label: 'Skate' },
  { id: 'limited', label: 'Limited' },
  { id: 'collaboration', label: 'Collab' },
];

export const SIZES_US = [
  '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5',
  '10', '10.5', '11', '11.5', '12', '13', '14',
];

export const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'popular', label: 'Most Popular' },
  { id: 'rating', label: 'Top Rated' },
];

export const SCREEN_NAMES = {
  // Auth
  WELCOME: 'Welcome',
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',

  // Main tabs
  HOME: 'Home',
  SEARCH: 'Search',
  CART: 'Cart',
  WISHLIST: 'Wishlist',
  PROFILE: 'Profile',

  // Nested
  PRODUCT_DETAIL: 'ProductDetail',
  CHECKOUT: 'Checkout',
  ORDER_SUCCESS: 'OrderSuccess',
  ORDER_DETAIL: 'OrderDetail',
  ORDERS: 'Orders',
  NOTIFICATIONS: 'Notifications',
  SETTINGS: 'Settings',
  ADDRESSES: 'Addresses',

  // Admin
  ADMIN_ORDERS: 'AdminOrders',
  ADMIN_DASHBOARD: 'AdminDashboard',
  ADMIN_PRODUCTS: 'AdminProducts',
  ADMIN_PROFILE: 'AdminProfile',
};

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export const ANIMATION_DURATION = {
  fast: 200,
  normal: 300,
  slow: 500,
  verySlow: 800,
};

export const HAPTIC = {
  LIGHT: 'light',
  MEDIUM: 'medium',
  HEAVY: 'heavy',
};
