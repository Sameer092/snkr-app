# 👟 SNKR — Premium Sneaker E-Commerce Platform

![Expo](https://img.shields.io/badge/Expo-SDK%2052-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.76.9-61DAFB?logo=react&logoColor=black)
![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)

> A production-level, full-stack sneaker marketplace built with React Native (Expo) + Node.js/Express/MongoDB.
> UI inspired by Nike SNKRS, StockX, GOAT, and Apple — with cinematic animations and an ultra-premium dark design.
> Includes a complete commerce backend: auth, catalog, cart, orders, Stripe payments, and real-time order updates.

---

## 📖 Overview

SNKR is a two-part project: a **React Native (Expo) mobile app** (`mobile/`) and a **Node.js/Express REST API** (`backend/`) backed by MongoDB, Redis, and Stripe. The mobile client uses Redux Toolkit + RTK Query for caching and background refetching, while the backend follows clean architecture (controllers → services → repositories → models) with JWT rotation, queues, and Socket.IO real-time updates.

---

## ✨ Features

- **Catalog** — featured / trending / new arrivals, full-text search, filters, brand & category chips
- **Product detail** — full-screen image gallery, size picker, reviews & ratings
- **Cart & checkout** — quantity controls, coupons, 3-step checkout (shipping → payment → review)
- **Payments** — Stripe with webhook-confirmed orders (not client response)
- **Orders** — history, timeline tracking, cancel, admin status management
- **Wishlist** — saved products with optimistic toggles
- **Accounts** — JWT auth (access + rotating refresh), Google OAuth, profile & stats
- **Realtime & UX** — Socket.IO order updates, push notifications, dark/light theme, skeleton loaders

---

## 🧱 Tech Stack

### Mobile
| Category | Technology |
|---|---|
| Framework | React Native 0.76.9 + Expo SDK 52 |
| Language | TypeScript 5.x |
| Navigation | React Navigation v6 |
| State | Redux Toolkit + RTK Query |
| Forms | React Hook Form + Zod |
| Animations | Reanimated 3 + Gesture Handler + Skia |
| UI | Expo LinearGradient, BlurView |
| Payments | Stripe React Native |
| Push | Expo Notifications + Firebase |

### Backend
| Category | Technology |
|---|---|
| Runtime | Node.js 20 (ESM) |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| Cache / Queue | Redis + BullMQ |
| Auth | JWT (access + refresh) |
| Payments | Stripe |
| Images / Email | Cloudinary / Resend |
| Real-time | Socket.IO |
| Docs / Container | Swagger (OpenAPI 3) / Docker Compose |

---

## 🗂 Project Structure

```
sneakers-app/
├── backend/          # Node.js + Express REST API
└── mobile/           # React Native (Expo) mobile app
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- iOS Simulator / Android Emulator, or the Expo Go app

### 1. Backend
```bash
cd backend
npm install
cp .env .env.local              # edit with your credentials
docker-compose --profile dev up # (recommended) — or: npm run dev
```
**API:** `http://localhost:5000` · **Swagger:** `http://localhost:5000/api/docs` · **Mongo Express:** `http://localhost:8081`

### 2. Mobile (in a second terminal)
```bash
cd mobile
npm install
npx expo start                  # or: npm run ios / npm run android
```

---

## ⚙️ Environment Variables

### Backend `.env`
| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | JWT secrets (min 32 chars) |
| `REDIS_HOST` | Redis host |
| `CLOUDINARY_*` | Cloudinary credentials |
| `FIREBASE_*` | Firebase Admin SDK credentials |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Stripe keys |
| `RESEND_API_KEY` | Resend email API key |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |

### Mobile
Set the API base URL (and any public keys) in the mobile app's env/config to point at your backend.

---

## 📡 API Endpoints (selected)

```
POST   /api/auth/register | login | google | refresh-token | logout
GET    /api/products      (paginated, filterable) · /featured · /trending · /search · /:id
GET    /api/cart          · POST /api/cart/add · PATCH /api/cart/items/:id
POST   /api/orders        · GET /api/orders/my-orders · POST /api/orders/webhook (Stripe)
GET    /api/wishlist      · POST /api/wishlist/:id/toggle
```
Full reference in the Swagger docs at `/api/docs`.

---

## 📦 Deployment

### Backend (Railway / Render / AWS)
```bash
docker build -t snkr-api .
# push to registry, deploy with health check on /api/health
```

### Mobile (EAS Build)
```bash
npm install -g eas-cli
eas build:configure
eas build --platform ios        # or: --platform android
eas submit --platform ios
```

**Security:** bcrypt password hashing, JWT rotation, Helmet headers, per-route rate limiting, Zod validation, Stripe webhook signature verification, CORS allowlist, RBAC (user/admin/super_admin).

---

## 📄 License

MIT — Built with ❤️ for sneaker culture.
