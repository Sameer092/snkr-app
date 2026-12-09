# SNKR — sneaker shop app

[![CI](https://github.com/Sameer092/snkr-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Sameer092/snkr-app/actions/workflows/ci.yml)

A sneaker store in two parts: a React Native (Expo) app for customers and shop staff, and a Node.js REST API with MongoDB behind it.

This is a portfolio project. It runs end to end with cash-on-delivery orders. Card payments and email are built on the server side and switch on when their keys are supplied; push notifications switch on with an Expo project id and a real phone; see [Known gaps](#known-gaps) for what is not finished.

## Screens

<p>
  <img src="docs/screens/welcome.png" alt="Welcome" width="24%" />
  <img src="docs/screens/home.png" alt="Home" width="24%" />
  <img src="docs/screens/search.png" alt="Search and filters" width="24%" />
  <img src="docs/screens/product.png" alt="Product" width="24%" />
</p>
<p>
  <img src="docs/screens/cart.png" alt="Cart" width="24%" />
  <img src="docs/screens/checkout.png" alt="Checkout review" width="24%" />
  <img src="docs/screens/order-placed.png" alt="Order placed" width="24%" />
  <img src="docs/screens/orders.png" alt="My orders" width="24%" />
</p>
<p>
  <img src="docs/screens/tracking.png" alt="Order tracking" width="24%" />
  <img src="docs/screens/profile.png" alt="Profile" width="24%" />
  <img src="docs/screens/dashboard.png" alt="Staff dashboard" width="24%" />
  <img src="docs/screens/staff-orders.png" alt="Staff orders" width="24%" />
</p>

Top row: welcome, home, search with filters, product. Middle: cart, checkout review, order placed, my orders. Bottom: order tracking, profile, staff dashboard, staff orders.

These are previews drawn from the app's own layout and colours with demo data (invented brands, products and people). They are not captures from a device.

## What it does

**Customers**
- Browse featured, trending and new products; search with brand, category and sort filters
- Product page with image gallery, sizes and sale prices
- Cart with stock checks, checkout in three steps (address, payment, review)
- Order history, order tracking timeline, cancel while an order is still early
- Live order updates: when staff change an order, the app shows it at once
- Notification settings saved on the account
- Wishlist
- Sign up, sign in, password reset by emailed code, delete account

**Staff** (role `admin` or `super_admin`)
- Dashboard with today's orders, pending orders and revenue
- Order list with status filter; move orders through `pending → confirmed → processing → shipped → delivered → refunded`, or cancel
- Product list

## Stack

| | |
|---|---|
| **Mobile** | Expo SDK 52, React Native 0.76, TypeScript, React Navigation 6, Redux + redux-thunk + redux-persist, axios, Formik + Yup, expo-secure-store, socket.io-client, expo-notifications |
| **Backend** | Node.js 20 (ES modules), Express 4, MongoDB + Mongoose 8, Redis (response cache, BullMQ workers), zod, JWT, Socket.IO |
| **Optional services** | Stripe (card payments), Resend (email), Expo push service (push), Cloudinary (image upload), Google sign-in |
| **Tooling** | ESLint, node:test + supertest + mongodb-memory-server, Jest (jest-expo), GitHub Actions |

## Structure

```
backend/
  server.js               start-up: database, Redis, workers, HTTP server
  src/
    app.js                Express app, middleware, routes
    config/               environment validation
    domains/              one folder per feature: routes, validators, controller, model
      auth/ products/ cart/ orders/ wishlist/ coupons/
    lib/                  clients: db, redis, stripe, email, push, images, tokens
    middleware/           auth, validation, rate limits, upload, error handler
    sockets/              live order updates
    utils/                money rules, shared schemas, errors, logger
    scripts/seed.js       sample products, coupons and an admin user
  test/                   API tests

mobile/
  App.tsx                 entry point
  src/
    routes/               screens: Auth/, Customer/, Admin/
    stacks/               navigation (auth, customer, admin)
    store/                Redux actions, reducers and API calls per feature
    library/              API client, secure token storage, live socket, push registration
    components/           shared UI
    utils/                pricing rules, formatters
    __tests__/            unit tests
```

## Setup

You need Node.js 20, MongoDB 7 and Redis 7. Docker is the easiest way to get the last two.

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Open `.env` and set the two JWT secrets. Each must be 32+ characters and they must differ:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Start MongoDB and Redis, load sample data, start the API:

```bash
docker compose up -d mongo redis
npm run seed        # 15 products, 2 coupons, admin@snkr.app / Admin1234
npm run dev         # http://localhost:5001
```

Check it: `curl http://localhost:5001/api/health`. API docs are at `http://localhost:5001/api/docs` (not served in production).

The server refuses to start, with a list of what is wrong, if a required variable is missing.

### 2. Mobile

```bash
cd mobile
npm ci
cp .env.example .env
npx expo start
```

Press `i` for the iOS simulator or `a` for the Android emulator, or scan the QR code with Expo Go (SDK 52).

`EXPO_PUBLIC_API_URL` in `mobile/.env` must point at the API:

| Where the app runs | Value |
|---|---|
| iOS simulator | `http://localhost:5001/api` |
| Android emulator | `http://10.0.2.2:5001/api` |
| Real phone | `http://<your computer's LAN IP>:5001/api` |

Sign in as `admin@snkr.app` / `Admin1234` for the staff screens, or create an account for the customer screens.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | yes | Token signing. 32+ characters, different from each other. Template values are refused in production. |
| `MONGO_URI` | no | Default `mongodb://localhost:27017/sneakers_db` |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | no | Default `localhost:6379` |
| `PORT` | no | Default `5001` |
| `CLIENT_URL` | no | Allowed CORS origin |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | no | Global rate limit, default 300 requests per 15 minutes per IP |
| `TRUST_PROXY` | no | Number of reverse proxies in front of the API. Set `1` on most hosts so rate limits see the real client IP. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | no | Card payments. Without them card orders return 503. |
| `RESEND_API_KEY`, `FROM_EMAIL` | no | Welcome, order and password-reset email. Without them no email is sent. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL` | no | Only for raw FCM tokens. The app registers Expo push tokens, which need no server key. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | no | Product image upload |
| `GOOGLE_CLIENT_ID` | no | Google sign-in. Without it the route returns 503. |
| `SEED_ADMIN_PASSWORD` | no | Password for the seeded admin user |

### Mobile (`mobile/.env`)

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Base URL of the API, including `/api`. Everything with the `EXPO_PUBLIC_` prefix is public; never put a secret there. |

## Scripts

| Where | Command | What it does |
|---|---|---|
| `backend/` | `npm run dev` | Start the API with reload |
| | `npm start` | Start the API |
| | `npm run seed` | Wipe and reload products and coupons, recreate the admin user. Refuses to run in production. |
| | `npm test` | API tests against an in-memory MongoDB |
| | `npm run lint` | ESLint |
| `mobile/` | `npx expo start` | Start the app |
| | `npm run typecheck` | TypeScript check |
| | `npm test` | Unit tests |
| | `npm run lint` | ESLint |

## API overview

All routes are under `/api`. Everything except product browsing, sign-up, sign-in and password reset needs `Authorization: Bearer <access token>`.

```
POST   /auth/register | /auth/login | /auth/google | /auth/refresh-token | /auth/logout
POST   /auth/forgot-password | /auth/reset-password
GET    /auth/me        PATCH /auth/me        DELETE /auth/me
PATCH  /auth/me/notification-preferences    POST|DELETE /auth/me/push-token

GET    /products       /products/featured | /trending | /new-arrivals | /search | /:idOrSlug
POST   /products/:id/reviews
POST   /products       PUT|PATCH /products/:id      DELETE /products/:id        (staff)

GET    /cart           POST /cart/add               PATCH|DELETE /cart/items/:itemId
PATCH  /cart/items/:itemId/save-later               DELETE /cart/clear          POST /cart/apply-coupon

POST   /orders         GET /orders/my-orders        GET /orders/:id             PATCH /orders/:id/cancel
GET    /orders         PATCH /orders/:id/status                                  (staff)
POST   /orders/webhook                                                           (Stripe, signed)

GET    /wishlist       POST /wishlist/:productId/toggle
```

## Live updates and push

- **Live updates** use Socket.IO on the same host as the API. The app connects with the access token after sign-in. Each user receives events for their own orders only; an order's room can be joined by its owner and staff.
- **Push notifications** go through Expo's push service. To switch them on:
  1. Run `npx eas init` in `mobile/` (adds `expo.extra.eas.projectId` to `app.json`).
  2. Build a development or store build with `eas build` and add your Apple / Firebase push credentials when EAS asks.
  3. Open the app on a real phone and allow notifications. The app registers the phone with the API by itself.

  Without a project id, or on a simulator, the app skips push silently. A push is sent when an order is placed and on every status change, unless the user switched "Order Updates" off in Settings. A device token is removed on sign-out and when the push service reports it dead.

## How security is enforced

- **Secrets** come from the environment only. `.env` is git-ignored; start-up validation refuses missing, short or identical JWT secrets, and template secrets in production.
- **Passwords** are hashed with bcrypt (cost 12). The same rule (8+ characters, letters and numbers) applies at sign-up, in the reset flow and in the app.
- **Sessions**: 15-minute access tokens and 7-day refresh tokens, signed with HS256 and separate secrets. Refresh tokens rotate on every use, are stored in the database only as SHA-256 hashes, and are limited to five devices per user. A password reset signs out every device.
- **On the phone**, tokens are kept in the Keychain / Keystore (`expo-secure-store`), not in plain storage and not in the persisted app state.
- **Input**: every route validates body, query and params with a strict zod schema. Unknown fields are refused, so a caller cannot set `role`, `soldCount` or another user's id. Ids must be ObjectIds and operator objects such as `{"$gt": ""}` are refused.
- **Authorization**: staff routes check the role on the server. Order and cart routes filter by the signed-in user. Live order updates can be joined by the order's owner and staff only.
- **Abuse limits**: global rate limit, a stricter limit on sign-in, sign-up, reset and account deletion, page-size caps on every list, 100 kB body limit, 5 MB image-only uploads.
- **Orders**: stock is reserved with a conditional update so the last pair cannot be sold twice; prices, tax and totals are computed on the server; Stripe webhooks are signature-checked.
- **Errors**: one error handler; no stack traces or database messages are returned in production. Email templates escape user text.
- **Tests** in `backend/test/` act as two users, a staff member and an anonymous caller, and state for each request whether it must succeed or be refused.

## Known gaps

Open items, most important first.

- **The Firebase key that was once committed must be rotated.** It was removed from the tree but is still in git history.
- **Card payments are not finished.** The server creates Stripe PaymentIntents and handles webhooks, but the app has no payment sheet, so only cash on delivery can be chosen. Apple Pay and Google Pay are not implemented at all. No real Stripe payment or refund has been tested.
- **Push notifications are untested on a real phone.** The code path (register the device, send through Expo, respect the user's switch, drop dead tokens) is covered by tests with the push service stubbed, but no real notification has been delivered. It needs an Expo project id and a device build. Only order updates send pushes; the promotions, new arrivals and price drop switches are saved but nothing sends those yet.
- **Live updates cover staff status changes.** Payment events from Stripe and a customer's own cancel on another device do not emit an event yet. The staff order list does not update live.
- **Email is untested against a real provider.** The reset code is 64 characters, meant for copy and paste. A short code with an attempt limit would be friendlier.
- **Email verification** is not implemented; an address is not confirmed at sign-up.
- **No transactions.** Checkout undoes its own steps when one fails, which works on a standalone MongoDB, but a server crash between two writes can leave stock reserved without an order.
- **Lists load one page.** Search shows the first 20 products; order lists the first 30–100. The staff dashboard counts revenue from the 100 most recent orders only.
- **Staff product editing** exists in the API but has no screen in the app. Image upload needs Cloudinary keys and is untested.
- **Background queues** (BullMQ) have workers but nothing adds jobs; email and push are sent inline.
- **Help and Terms & Privacy** text in the app is a draft without legal review, and the contact address is empty.
- **Dependencies**: Expo SDK 52 is several versions behind, and `npm audit` still reports advisories that need major upgrades (Expo SDK, Mongoose / MongoDB driver, zod 4). The app installs with `legacy-peer-deps` because of one outdated peer range.
- **TypeScript** runs with `strict: false`, and lint has 41 warnings (unused imports, hook dependency hints).
- **Android** and real devices have not been tested; development so far was on the iOS simulator.
- **Docker**: `docker compose up` for the API container runs with `NODE_ENV=production`, so it needs real JWT secrets in `.env`. The compose file publishes MongoDB and Redis ports without passwords and is meant for local use only.
