# SNKR — Premium Sneaker E-Commerce Platform

> A production-level, full-stack sneaker marketplace built with React Native (Expo) + Node.js/Express/MongoDB.  
> UI inspired by Nike SNKRS, StockX, GOAT, and Apple — with cinematic animations and ultra-premium dark design.

---

## Project Structure

```
sneakers-app/
├── backend/          # Node.js + Express REST API
└── mobile/           # React Native (Expo) mobile app
```

---

## Tech Stack

### Backend
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 (ESM) |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Cache | Redis |
| Auth | JWT (access + refresh tokens) |
| Payments | Stripe |
| Images | Cloudinary |
| Email | Resend |
| Push Notifications | Firebase Admin SDK |
| Queue | BullMQ |
| Real-time | Socket.IO |
| Logging | Winston |
| Validation | Zod |
| Docs | Swagger / OpenAPI 3.0 |
| Container | Docker + Docker Compose |

### Mobile
| Layer | Technology |
|-------|-----------|
| Framework | React Native 0.76 + Expo 52 |
| Language | TypeScript |
| Navigation | React Navigation v6 |
| State | Redux Toolkit + RTK Query |
| Forms | React Hook Form + Zod |
| Animations | Reanimated 3 + Gesture Handler |
| UI | Expo LinearGradient, BlurView |
| Storage | AsyncStorage |
| Payments | Stripe React Native |
| Push | Expo Notifications + Firebase |

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- Expo CLI (`npm install -g expo-cli`)
- EAS CLI (for builds)

---

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file and fill in your keys
cp .env .env.local
# Edit .env with your credentials

# Start with Docker (recommended)
docker-compose --profile dev up

# OR run locally (requires MongoDB + Redis running)
npm run dev
```

**API runs at:** `http://localhost:5000`  
**Swagger docs:** `http://localhost:5000/api/docs`  
**Mongo Express UI:** `http://localhost:8081`

---

### Mobile Setup

```bash
cd mobile

# Install dependencies
npm install

# Start Expo dev server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android
```

---

## Environment Variables

### Backend `.env`

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | JWT access token secret (min 32 chars) |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) |
| `REDIS_HOST` | Redis host |
| `CLOUDINARY_*` | Cloudinary credentials |
| `FIREBASE_*` | Firebase Admin SDK credentials |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret (`whsec_...`) |
| `RESEND_API_KEY` | Resend email API key |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |

---

## API Endpoints

### Authentication
```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Login
POST   /api/auth/google            Google OAuth
POST   /api/auth/refresh-token     Rotate refresh token
POST   /api/auth/logout            Logout
POST   /api/auth/forgot-password   Send reset email
POST   /api/auth/reset-password    Reset password
GET    /api/auth/me                Get current user
PATCH  /api/auth/me                Update profile
```

### Products
```
GET    /api/products               List products (paginated, filterable)
GET    /api/products/featured      Featured products
GET    /api/products/trending      Trending products
GET    /api/products/new-arrivals  New arrivals
GET    /api/products/search        Full-text search
GET    /api/products/:id           Single product
POST   /api/products               Create (admin)
PUT    /api/products/:id           Update (admin)
DELETE /api/products/:id           Soft delete (admin)
POST   /api/products/:id/reviews   Add review
```

### Cart
```
GET    /api/cart                   Get cart
POST   /api/cart/add               Add item
PATCH  /api/cart/items/:id         Update quantity
DELETE /api/cart/items/:id         Remove item
DELETE /api/cart/clear             Clear cart
POST   /api/cart/apply-coupon      Apply coupon code
```

### Orders
```
POST   /api/orders                 Create order
GET    /api/orders/my-orders       User's orders
GET    /api/orders/:id             Order detail
PATCH  /api/orders/:id/cancel      Cancel order
POST   /api/orders/webhook         Stripe webhook
GET    /api/orders                 All orders (admin)
PATCH  /api/orders/:id/status      Update status (admin)
```

### Wishlist
```
GET    /api/wishlist               Get wishlist
POST   /api/wishlist/:id/toggle    Add/remove product
```

---

## App Screens

| Screen | Description |
|--------|-------------|
| **Welcome** | Animated hero with rotating product images |
| **Login** | Email/password with animated entry |
| **Register** | Account creation with validation |
| **Home** | Hero banners, flash sale, trending, new arrivals, brands |
| **Product Detail** | Full-screen image gallery, size picker, add to cart |
| **Search** | Debounced search, filters, sort, brand/category chips |
| **Cart** | Items list, quantity controls, coupon, order summary |
| **Checkout** | 3-step: shipping → payment → review |
| **Order Success** | Animated confirmation screen |
| **Wishlist** | Saved products grid |
| **Profile** | User stats, menu, order history |
| **Orders** | Order list with status tracking |
| **Order Detail** | Timeline tracking, item breakdown |
| **Notifications** | Push notification history |
| **Settings** | Dark/light mode, notification preferences |

---

## Architecture Highlights

### Backend
- **Clean architecture**: controllers → services → repositories → models
- **JWT rotation**: refresh tokens rotated on every use, stored hashed
- **Redis caching**: product lists cached at 5-minute TTL, invalidated on mutation
- **BullMQ queues**: email and push notification jobs processed asynchronously
- **Socket.IO**: real-time order status updates pushed to connected clients
- **Rate limiting**: global + per-route limiters, auth endpoints at 10 req/15min
- **Error handling**: centralized middleware with ApiError classes
- **Stripe webhooks**: payment confirmation via webhook (not client response)

### Mobile
- **RTK Query**: automatic caching, invalidation, and background refetching
- **Token refresh**: interceptor silently refreshes expired access tokens
- **Reanimated 3**: all animations run on the UI thread — 60fps guaranteed
- **Optimistic UI**: wishlist toggles update instantly without waiting for API
- **Dark/Light theme**: full theming system via React Context
- **Skeleton loaders**: shimmer animations during data loading

---

## Docker Commands

```bash
# Development (includes Mongo Express)
docker-compose --profile dev up

# Production
docker-compose up -d

# Stop all
docker-compose down

# View logs
docker-compose logs -f api

# Rebuild
docker-compose up --build
```

---

## Production Deployment

### Backend (Railway / Render / AWS)
1. Set all environment variables
2. `docker build -t snkr-api .`
3. Push to container registry
4. Deploy with health check on `/api/health`

### Mobile (EAS Build)
```bash
# Install EAS CLI
npm install -g eas-cli

# Configure EAS
eas build:configure

# Build for iOS
eas build --platform ios

# Build for Android  
eas build --platform android

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

---

## Security Checklist

- [x] Passwords hashed with bcrypt (cost factor 12)
- [x] JWT access tokens (15min) + refresh token rotation
- [x] HTTP-only cookie for refresh token
- [x] Helmet.js security headers
- [x] Rate limiting on all endpoints
- [x] Input validation with Zod on every route
- [x] MongoDB injection prevention (Mongoose strict mode)
- [x] Stripe webhook signature verification
- [x] CORS restricted to known origins
- [x] Environment variables for all secrets
- [x] Role-based access control (user/admin/super_admin)

---

## License

MIT — Built with ❤️ for sneaker culture.
