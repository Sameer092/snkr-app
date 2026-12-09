import { Platform } from 'react-native';

// Set EXPO_PUBLIC_API_URL in mobile/.env (see .env.example). The fallback only suits a
// simulator on the same machine as the API; the Android emulator reaches the host at 10.0.2.2.
const DEV_API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5001/api' : 'http://localhost:5001/api';
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || DEV_API_URL).replace(/\/+$/, '');

if (!__DEV__ && !API_BASE_URL.startsWith('https://')) {
  // A release build must never send passwords and tokens over plain http.
  console.error('EXPO_PUBLIC_API_URL must be an https URL in release builds.');
}

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING = 9.99;

const BRANDS = [
  'Nike', 'Adidas', 'Jordan', 'New Balance', 'Puma',
  'Reebok', 'Converse', 'Vans', 'Asics', 'Saucony',
  'Brooks', 'On Running', 'Hoka', 'Salomon', 'Yeezy',
];

const CATEGORIES = [
  { id: 'running', label: 'Running' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'training', label: 'Training' },
  { id: 'skate', label: 'Skate' },
  { id: 'limited', label: 'Limited' },
  { id: 'collaboration', label: 'Collab' },
];

const SIZES_US = [
  '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5',
  '10', '10.5', '11', '11.5', '12', '13', '14',
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'popular', label: 'Most Popular' },
  { id: 'rating', label: 'Top Rated' },
];

const ORDER_STATUSES = [
  'pending', 'confirmed', 'processing', 'shipped',
  'delivered', 'cancelled', 'refunded',
];

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

// Only methods with a working flow end to end are enabled. Card payments need the Stripe
// payment sheet in the app and Stripe keys on the server; until then they are shown as
// "coming soon" so nobody places an order that can never be paid.
const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', icon: 'cash-outline', enabled: true },
  { id: 'stripe', label: 'Credit / Debit Card', icon: 'card-outline', enabled: false },
  { id: 'apple_pay', label: 'Apple Pay', icon: 'logo-apple', enabled: false },
  { id: 'google_pay', label: 'Google Pay', icon: 'logo-google', enabled: false },
];

export {
  API_BASE_URL,
  TAX_RATE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING,
  BRANDS,
  CATEGORIES,
  SIZES_US,
  SORT_OPTIONS,
  ORDER_STATUSES,
  ALLOWED_TRANSITIONS,
  PAYMENT_METHODS,
};
