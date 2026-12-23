# ♻️ EcoCollect - Smart Waste Collection & Recycling Platform

A complete full-stack platform that lets **households and businesses request waste collection**, lets **operators manage pickups and recycling**, and gives **administrators** full control over categories, areas, operators, requests, payments and analytics.

Built with the requirements of *Assignment-10 (CAT-0014)* in mind: three user roles, a tracked request/payment/recycling workflow, server-side fee calculation, server-verified payments, AI recycling assistant and aggregation-powered dashboards.

![stack](https://img.shields.io/badge/Next.js-16-000) ![stack](https://img.shields.io/badge/Express-4-3c873a) ![stack](https://img.shields.io/badge/MongoDB-Mongoose-13aa52) ![stack](https://img.shields.io/badge/Tailwind-v4-38bdf8)

## 🌐 Live links

| | URL |
| --- | --- |
| **Frontend** | https://waste-collecting-platform-client.vercel.app |
| **Backend API** | https://waste-collecting-platform-server.vercel.app |
| **GitHub** | https://github.com/mah11-dot-ui/B14-A1-waste-collecting-platform |

---

## ✨ Highlights

| Area | What's implemented |
| --- | --- |
| **Public site** | Hero, dynamic waste categories, why choose us, how it works, recycling awareness, testimonials, FAQ, CTA, footer |
| **Auth** | Email/password registration & login, JWT Bearer auth, role-based access control, profile & password management |
| **Customer** | Overview stats, multi-step pickup request, request list/details, payment history, profile |
| **Operator** | Assigned queue, pickup scheduling, actual-weight collection, fee confirmation, recycling records |
| **Admin** | Platform analytics (9 KPI cards + 5 charts), category CRUD, operator management, service-area CRUD, request approval/assignment/rejection |
| **Workflow** | `REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED` (+ `REJECTED`, `CANCELLED`) |
| **Payments** | Server-created sessions, signed server-side verification, duplicate-payment protection, retry for failed/cancelled payments |
| **AI assistant** | EcoBot chat widget powered by Gemini when configured, with a built-in knowledge fallback |
| **Data** | Mongoose models, aggregation pipelines for every dashboard, search/filter/sort/pagination |
| **UX** | Fully responsive, skeleton loaders, custom 404/500/403 pages, in-app notifications, modals & confirmations |

---

## 🗂 Project structure

```
waste-collecting-platform/
├── client/                     # Next.js 16 App Router + Tailwind CSS v4
│   ├── public/
│   │   ├── fonts/              # Lora display font
│   │   └── images/             # hand-crafted SVG illustrations
│   └── src/
│       ├── app/
│       │   ├── (site)/         # public pages: home, about, services, categories, legal
│       │   ├── (auth)/         # login + register
│       │   ├── dashboard/      # customer area
│       │   ├── operator/       # operator area
│       │   ├── admin/          # admin area
│       │   ├── payment/        # checkout page
│       │   ├── unauthorized/   # 403 page
│       │   ├── not-found.tsx   # custom 404
│       │   ├── error.tsx       # custom 500 boundary
│       │   └── global-error.tsx
│       ├── components/         # brand, ui primitives, site & dashboard pieces
│       └── lib/                # api client, auth context, types, utils
└── server/                     # Express + Mongoose API
    ├── src/
    │   ├── config/db.js        # MongoDB connection (+ embedded fallback)
    │   ├── middleware/auth.js  # JWT verification & role guard
    │   ├── models/             # User, Category, Area, CollectionRequest, Payment, Recycling*, Notification, Counter
    │   ├── routes/             # auth, categories, areas, operators, requests, payments,
    │   │                       # recycling, notifications, stats, ai, upload
    │   ├── seed.js             # rich demo data
    │   └── index.js            # app entry
    ├── uploads/                # uploaded images (served at /uploads)
    └── .env.example
```

---

## 🚀 Getting started

**Prerequisites:** Node.js 20+ and npm. MongoDB is *optional* for local development.

### 1. Backend (server)

```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run seed              # loads demo data (accounts, categories, 29 requests…)
npm run dev               # http://localhost:5000
```

- If `MONGODB_URI` is empty, the API starts an **embedded MongoDB** (`mongodb-memory-server`) and persists data to `server/.mongo-data` - no MongoDB installation required. The first start downloads the MongoDB binary, so give it a minute.
- ⚠️ Only one process can use `.mongo-data` at a time: **stop the API before re-running the seed**, then start it again.
- To use a real MongoDB, set `MONGODB_URI=mongodb://127.0.0.1:27017/ecocollect` and run `npm run seed` once.

### 2. Frontend (client)

```bash
cd client
npm install
# create .env.local with NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev               # http://localhost:3000
```

---

## 🔑 Demo accounts

All demo accounts are created by `npm run seed`.

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@ecocollect.com` | `Admin@123` |
| **Operator** | `karim@ecocollect.com` | `Operator@123` |
| **Operator** | `rafiq@ecocollect.com` | `Operator@123` |
| **Customer** | `ayesha@example.com` | `Customer@123` |
| **Customer** | `tanvir@example.com` | `Customer@123` |
| **Customer** | `nusrat@example.com` | `Customer@123` |

The login page also has one-click demo credential buttons.

---

## 🔄 How the workflow fits together

1. **Customer** submits a request (categories, estimated weights, address, area, date, slot).
   - Unit prices are snapshotted, estimated fee is calculated, status `REQUESTED`, payment `UNPAID`.
2. **Admin** approves and assigns an active operator → `APPROVED` (or rejects with a reason → `REJECTED`).
3. **Operator** confirms a pickup schedule → `SCHEDULED`.
4. **Operator** records actual weights per category → `COLLECTED`.
5. **Operator** confirms the final fee → `AWAITING_PAYMENT`.
   - The fee is **always calculated on the server**: `Σ actualWeight × savedUnitPrice`.
6. **Customer** pays through the checkout page → the server verifies the payment signature → payment `PAID`, request `PAID`.
7. **Operator** records recyclable / non-recyclable weights per category (must equal the collected weight) and marks the request `COMPLETED`.

### Trying a payment (manual walkthrough)

A request can only be paid once its status is `AWAITING_PAYMENT`:

1. Log in as a demo **Customer** (e.g. `ayesha@example.com` / `Customer@123`).
2. Seeded data already contains requests in `AWAITING_PAYMENT` - open one from **My Requests** (or drive a fresh request through Admin → Operator first).
3. Click **Pay Now** on the request details page.
4. On the checkout page pick a method and press **Pay** (demo gateway), or complete the hosted SSLCommerz checkout when configured.

The request and the payment both become `PAID` only after the server verifies the result.

### Payment gateway note

Two gateways are supported, selected with `PAYMENT_PROVIDER` in `server/.env`:

- **`demo`** (default) - a bundled demo gateway that mirrors a real integration: sessions are created on the Express server, responses are **verified server-side with an HMAC signature**, duplicate transactions are rejected atomically, and failed/cancelled payments leave the request unpaid so customers can retry.
- **`sslcommerz`** - the real SSLCommerz hosted checkout. Set `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX=true|false` and a public `SERVER_URL`. The server creates the session, redirects the customer to the gateway, and validates every callback (`val_id`) with SSLCommerz before a payment is trusted - amount, currency and transaction id are matched against the stored payment, and the same transaction can never be processed twice.

Both providers share the same request/payment state machine, so the rest of the platform is unaffected by the choice.

### AI assistant

`EcoBot` (floating chat on every page) calls `POST /api/ai/chat`. When `GEMINI_API_KEY` is set in `server/.env`, answers come from Gemini with a recycling-focused system prompt. Without a key, a built-in knowledge assistant answers so the demo still works. The AI never invents request, payment or platform data.

### Google sign-in

`POST /api/auth/google` verifies a Google ID token when `GOOGLE_CLIENT_ID` is configured. Without it, the UI explains that Google sign-in is not configured yet.

### Image uploads

`POST /api/upload` stores validated images (JPG/PNG/WEBP/GIF, ≤5 MB) in MongoDB and serves them from `/api/upload/file/:id`, so uploads keep working on serverless hosts with a read-only filesystem. Seeded category illustrations live in `server/uploads/categories` and are served at `/uploads/...`. The storage layer is isolated in `server/src/routes/upload.js` - swap it for Cloudinary by replacing the storage engine if you prefer a dedicated image CDN.

---

## 🔌 API overview

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | register, login, Google, me, profile, password |
| `/api/categories` | public active list · admin CRUD (deactivates used categories) |
| `/api/areas` | public active list · admin CRUD |
| `/api/operators` | admin-only operator accounts + statistics |
| `/api/requests` | create (customer), role-scoped list, detail, cancel, approve/reject (admin), schedule/collect/confirm/completed (operator) |
| `/api/payments` | checkout session, session info, server-side verify, history |
| `/api/recycling` | centers, per-request records, operator processing |
| `/api/notifications` | list, unread count, mark read |
| `/api/stats` | `public`, `customer`, `operator`, `admin` (aggregation pipelines) |
| `/api/ai/chat` | EcoBot assistant |
| `/api/upload` | validated image upload |

All protected endpoints expect `Authorization: Bearer <token>`.

---

## 🛡 Security & validation

- Passwords hashed with bcrypt; never returned by the API.
- Public registration is **customer-only** - roles cannot be chosen by the user and cannot be changed by themselves.
- Every private endpoint verifies the JWT and checks ownership (customers see their requests, operators only assigned ones).
- Admin-only routes are guarded by role middleware.
- Mongoose validation + explicit server checks for weights, areas, status transitions and recycling totals.
- Payments are only marked PAID after server-side signature verification; a request can have at most one successful payment.
- Inactive users are blocked at the auth middleware level.

---

## 🧪 Useful things to try

- Log in as the **customer**, open an `Awaiting payment` request and pay through the checkout page (try *Simulate failure* first, then retry).
- Log in as an **operator**, schedule a pickup, record weights (the final fee updates from actual kg), confirm it, then record recycling.
- Log in as the **admin** and watch the dashboard charts move after each action.
- Search/filter/sort the request tables; try deleting a category that is used by requests - it is deactivated instead of deleted.

---

## 📝 Notes

- The frontend talks to the API through `NEXT_PUBLIC_API_URL`; no waste category or area data is hardcoded on the frontend - all of it comes from MongoDB.
- Request numbers use the format `SWC-<year>-<sequence>` and are generated with an atomic counter.
- The API uses embedded MongoDB only when no `MONGODB_URI` is provided; production deployments should always point at a real MongoDB instance.
