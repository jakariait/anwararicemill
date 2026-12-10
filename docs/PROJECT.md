# Project Context

> Verified against the existing codebase. Do not treat placeholders as facts.
> No secret values are recorded here — see `.env` files (untracked) for values.

## 1. Product overview
- **Project name:** MERNEcommerce (repository/folder name; `package.json` names are `backend` and `frontend`).
- **Purpose:** E-commerce platform with a customer storefront and an admin management panel (products, categories, orders, coupons, blogs, couriers, payment gateway config, SEO, etc.).
- **Primary users:** Customers (storefront + user account area) and Admins (admin panel with per-permission access).
- **Core workflows:** Browse/search products → cart → checkout → order placement (guest or logged-in) → payment (Cash on Delivery or bKash) → order tracking; admin order fulfillment and courier dispatch (Pathao / Steadfast).
- **Business-critical behavior (verified in code):**
  - Product stock, `finalPrice`, `finalDiscount` are derived in `ProductModel` pre-save hooks; combo products derive stock from bundled products and never from user input.
  - Order `totalAmount`/`dueAmount` are recomputed in `OrderModel` pre-save and pre-`findOneAndUpdate` hooks.
  - Admin permissions are enforced server-side via `checkPermission(...)` per route.
  - Separate admin and user JWTs; tokens must not cross sessions (enforced in `frontend/src/lib/http.js`).

## 2. Technology stack
| Area | Actual technology/version |
|---|---|
| Frontend | React 19 (`react` / `react-dom` ^19.1.0) |
| Build tool | Vite ^6.3.5 (`@vitejs/plugin-react`, `@tailwindcss/vite`) |
| Language | JavaScript (JSX); no TypeScript in source (`jsconfig.json` only) |
| UI/styling | Tailwind CSS v4 + shadcn/ui (`components.json`, new-york), PrimeReact, Radix UI, Emotion, SCSS (`sass-embedded`) |
| State management | Zustand ^5 (`src/store/*`), TanStack React Query ^5, React Router ^7 |
| Backend | Node.js + Express ^5.1.0 (CommonJS) |
| Database | MongoDB via Mongoose ^8.10.1 (`mongodb` driver ^7) |
| Cache | Redis ^5 (`redis` client, `backend/config/redisClient.js`) |
| Authentication | JWT (`jsonwebtoken` ^9, 12h expiry) + `bcryptjs` ^3 |
| File storage | Local disk (`backend/uploads/`), served statically at `/uploads`; images processed with `sharp` |
| Deployment | VPS + PM2 + Nginx (`deploy.sh`, `deploy-backend.sh`), GitHub Actions on push to `main`; `frontend/vercel.json` present |
| Tests | Backend: Jest ^29 + Supertest + `mongodb-memory-server`; Frontend: Playwright ^1.64 (E2E) |

## 3. Repository map
| Path | Responsibility |
|---|---|
| `backend/` | Express API: routes, controllers, services, models, middlewares, config, uploads, tests |
| `frontend/` | Vite + React SPA: pages (user/admin), components, Zustand stores, utils, e2e tests |
| `docs/` | Project documentation and engineering standards (incl. `FRONTEND_STANDARDS.md`) |
| `.github/workflows/` | CI/CD (`deploy.yml` — SSH deploy to VPS on push to `main`) |
| `backend/uploads/` | Locally stored uploaded images (git-ignored) |
| `backend/__mocks__/` | Jest mocks for `redis` and `nodemailer` |
| `backend/tests/` | Jest + Supertest suites (security, rate limiting, upload) with `mongodb-memory-server` |
| `frontend/scripts/` | Build-time scripts (`generateSitemap.js` → `robots.txt` + `sitemap.xml`) |
| `frontend/e2e/` | Playwright end-to-end specs |

Frontend source layout (`frontend/src/`):
| Path | Responsibility |
|---|---|
| `main.jsx`, `App.jsx` | App bootstrap and route table (public / user / admin branches) |
| `pagesUser/` | Customer-facing pages (28) |
| `pagesAdmin/` | Admin panel pages (37) |
| `component/componentGeneral/` | Shared storefront components (~74) |
| `component/componentAdmin/` | Admin components (~78) |
| `component/skeleton/` | Loading skeletons |
| `components/ui/` | shadcn/ui primitives (38, `.jsx`) |
| `components/admin/dashboard/` | Dashboard widgets (charts, tables, stat cards) |
| `store/` | Zustand stores (auth, cart, products, orders, etc.) |
| `lib/` | `http.js` (axios + 401 handling), `utils.js` |
| `utils/` | Formatting, sanitization, display helpers |

Backend utility scripts (not part of the request runtime): `backend/duplicateDb.js` (DB copy utility), `backend/mongo_backup.sh` (`mongodump` backup to `uploads/DatabaseBackup`).

Root-level `docker-compose.yml` and root `.env` (`CONTAINER_CONFIG`) define an auxiliary Google Tag Manager preview/tagging container stack; they are not part of the MERN application runtime.

## 4. Architecture
Request/data flow (verified):

`Browser (React SPA) -> axios (VITE_API_URL) -> Express app (`/api`) -> global middlewares (cors, mongoSanitize, helmet, hpp, xss, rate limit) -> route -> auth (adminProtect / userProtect) + checkPermission -> controller -> service -> Mongoose model -> MongoDB`

- **Frontend entry points:** `frontend/src/main.jsx` → `App.jsx`. Routing via `react-router-dom` `BrowserRouter` with three branches: public (`Layout`), user-protected (`UserProtectedRoute` + `UserLayout`), admin-protected (`ProtectedRoute` + `LayoutAdmin`). Pages are lazy-loaded (`React.lazy` + `Suspense`).
- **API base URL:** `VITE_API_URL` (e.g. `http://localhost:5050/api`). Vite dev server proxies `/api` to `http://localhost:5050` (`vite.config.js`).
- **Route organization:** Single router `backend/routes/api.js` mounted at `/api/`. ~40 controllers/services/models grouped by domain (products, categories, brands, flags, cart, wishlist, orders, coupons, shipping, blog, couriers, payment, config, SEO, etc.).
- **Business logic location:** `backend/services/*` (e.g. `productService.js`, `orderService.js`); controllers handle HTTP concerns and file mapping.
- **Shared components/utilities:** `frontend/src/components`, `frontend/src/component`, `frontend/src/lib` (`http.js`, `utils.js`), `frontend/src/utils`; backend `backend/utils/toId.js`, `backend/utility/{generateToken,sendEmail}.js`.
- **Background jobs / queues / caches:** No job queue. Redis used as an HTTP GET cache (`redisCacheMiddleware`, 1h TTL, e.g. `/api/products`) with pattern-based invalidation on writes.
- **External services / integrations:** bKash (payment), Pathao & Steadfast (couriers), BD courier API, SMTP email (`nodemailer`) for OTP/password reset. Failure behavior is handled per-service in the corresponding service/controller.

## 5. Domain model and business rules
Key Mongoose models in `backend/models/` (41 models). Most use `{ timestamps: true, versionKey: false }`.

- **User** (`UserModel`): `fullName`, `email` (unique, sparse), `phone` (unique, sparse), `address`, `password` (`select:false`, bcrypt), `resetOTP`/`resetOTPExpiry` (`select:false`), `rewardPoints`, `accountDeletion`. Password hashed in pre-save; `comparePassword` method.
- **Admin** (`AdminModel`): `name`, `email` (unique), `mobileNo` (unique), `password` (bcrypt), `permissions: [String]`. `matchPassword` method. Permissions drive `checkPermission`.
- **Product** (`ProductModel`): `productId` (auto-increment via `CounterModel`), `slug` (auto from name + productId), category/subCategory/childCategory/brand refs, `flags[]`, `variants[]` (attributes + price/stock/discount), `isCombo` + `comboProducts[]`, `finalPrice`/`finalDiscount`/`finalStock` (derived), `isActive`. Text + compound indexes.
- **Order** (`OrderModel`): `orderNo` (unique), `userId` (optional — guest orders allowed), `orderStatus` enum (`pending, approved, intransit, delivered, returned, cancelled`), `orderSource` (`web|admin`), `paymentMethod` (`cash_on_delivery, bkash, nagad, card`), `paymentStatus` (`unpaid|paid`), `items[]` (with combo selections), totals (`subtotalAmount, promoDiscount, deliveryCharge, vat, totalAmount, advanceAmount, dueAmount`), courier fields (`courierProvider: pathao|steadfast`, `courierConsignmentId`). Totals recomputed in hooks.
- **Cart** (`CartModel`): one cart per `user` (unique), `items[]` with variant/combo data.
- **Coupon** (`CouponModel`): `code` (unique, uppercase), `type` (`amount|percentage`), `value`, `minimumOrder`, `startDate`/`endDate`, `status`, `usageLimit`/`usedCount`/`usedBy[]`.
- **Category / SubCategory / ChildCategory**, **Brand**, **Flag**, **ProductOption** (variant options), **Shipping**, **FreeDeliveryAmount**, **VatPercentage**, **AbandonedCart**, **Blog**, **CustomerFeedback**, **GeneralInfo**, **Meta**, **Carousel**, **FeatureImage**, **MarqueeMessage**, **SocialMediaLink**, **PageContent**, **Faq**, **Newsletter**, **Contact**, courier/payment config models (`BkashConfig`, `PathaoConfig`, `SteadfastConfig`), counters, `OrderSpamProtection`/`BlockedPhone`.
- Deletion behavior: product deletes also unlink associated image files from `uploads/` (see `productService.deleteProduct`). Multi-tenant isolation is not applicable; access is role/permission based (admin) or per-user (user owns cart/wishlist/orders).

## 6. API conventions
- **Base path:** `/api` (all routes in `backend/routes/api.js`).
- **Authentication mechanism:** `Authorization: Bearer <JWT>`. Admin routes use `adminProtect`; user routes use `userProtect`. `authenticateToken`/`authenticateUserToken` are alternate verifiers. Tokens signed with `JWT_SECRET`, 12h expiry.
- **Standard success response:** varies by controller; common shapes are `{ success: true, message, data }` (e.g. product create) and `{ message, user }` / `{ message, ... }` (auth). No single global envelope.
- **Standard error response:** `{ message }` or `{ success: false, message, error }`. Status codes used: 400 (validation), 401 (auth), 403 (forbidden/permission), 404 (not found), 500 (server).
- **Pagination/filtering:** query params `page`, `limit`, `sort`, plus filters (`category`, `subcategory`, `childCategory`, `stock`, `flags`, `isActive`, `search`, `brand`). List responses return `{ products, totalProducts, totalPages, currentPage }`.
- **API versioning:** none.
- **Rate limiting:** global 2000 req/min/IP; login 10/15min; admin login 5/15min; password reset 3/15min; order tracking 20/15min.

## 7. Local development
Verified scripts from `backend/package.json` and `frontend/package.json`:
```bash
# Backend (from backend/)
npm install
npm run dev-backend        # node --watch index.js  (port 5050)

# Frontend (from frontend/)
npm install
npm run dev-frontend       # vite  (port 5173, proxies /api -> 5050)

# Backend tests (from backend/)
npm test                   # jest --forceExit --detectOpenHandles

# Frontend lint / e2e (from frontend/)
npm run lint               # eslint .
npm run test:e2e           # playwright test

# Formatting (both packages)
npm run format             # prettier --write .
npm run format:check       # prettier --check .

# Frontend build (from frontend/)
npm run build              # generateSitemap + vite build
```
Note: backend has no `lint` or `build` script; frontend has no `test` (unit) script — only `test:e2e`.

## 8. Environment variables
Names only — values live in untracked `.env` files. Never commit real values.

Backend (`backend/.env`):
| Variable | Required? | Purpose |
|---|---|---|
| `PORT` | yes (defaults 5050) | API port |
| `CLIENT_URL` | yes | Comma-separated allowed CORS origins |
| `JWT_SECRET` | yes | JWT signing secret |
| `MONGO_URI` | yes | MongoDB connection string |
| `BD_COURIER_API_KEY` | used by courier integration | BD courier API key |
| `EMAIL_USER` | used by email/OTP | SMTP user |
| `EMAIL_PASS` | used by email/OTP | SMTP password |
| `STORE_URL` | used by integrations | Storefront base URL |
| `UPLOADS_URL` | used by integrations | Public uploads base URL |

Frontend (`frontend/.env`, all `VITE_*` are public):
| Variable | Required? | Purpose |
|---|---|---|
| `VITE_API_URL` | yes | API base URL (e.g. `.../api`) |
| `FRONTEND_URL` | used | Storefront URL |
| `VITE_API_SERVER` | used | API server origin |

## 9. Frontend Language Rules
- **Framework:** React
- **Language:** JavaScript
- **Syntax:** JSX
- **Do not use TypeScript.**
- Follow existing JavaScript module and component conventions.

## 10. Constraints and decisions
- **Supported runtime versions:** Not pinned in repo (no `.nvmrc`/`engines`). Uses ESM on frontend (`"type": "module"`) and CommonJS on backend.
- **Browser/device support:** Not explicitly declared; Vite build targets `es2020`.
- **Data/privacy constraints:** Passwords bcrypt-hashed; `password`/`resetOTP` are `select:false`. No formal retention policy in repo (account deletion request flag exists on `User`).
- **Performance constraints:** Redis GET cache (1h TTL) on selected routes; products list paginated; manual vendor chunking in `vite.config.js`.
- **Deployment constraints:** VPS path `/var/www/MERNEcommerce`, PM2 app `MERNEcommerce`, Nginx; deploy scripts use `git reset --hard origin/main` and rollback on error.
- **Decisions that should not be changed without approval:** Separate admin/user token handling; server-side permission checks; derived product/order totals in model hooks; combo stock derivation.

## 11. Known issues
- `backend/.env` and `frontend/.env` exist locally with real secrets but are git-ignored and not tracked (verified via `git ls-files`). Treat any future exposure as a rotation event.
- No backend lint/type-check/build script and no frontend unit-test script; only `format:check`, backend `jest`, and frontend `playwright` are available.
- No application test/CI job runs tests on push — `.github/workflows/deploy.yml` only deploys.
- `frontend/pw.preview.config.js` hardcodes an absolute `testDir` pointing at a different machine/project (`/Users/jakaria/Desktop/ClothingEcommerce/frontend/e2e`); the preview E2E config will not resolve `e2e/` in this repo until that path is fixed to `./e2e`.
- Root `docker-compose.yml` / root `.env` relate to an auxiliary GTM container, not the MERN app; do not assume they configure the app runtime.