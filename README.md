# SwiftParcel Courier Booking & Tracking System

**Course:** ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (Set A)  
**Student:** `24CE042` | **Batch:** `B1`  
**Repository:** `itue301-exam-24ce042-B1`

---

## Project Structure

```text
├── backend/
│   ├── config/db.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   ├── ProfileSection.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── CustomerDashboard.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyParcelsPage.jsx
│   │   │   └── TrackParcelPage.jsx
│   │   ├── utils/parcelHelpers.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

---

## MongoDB Setup Steps

1. Ensure MongoDB Community Server is running locally on `127.0.0.1:27017` (or configure a MongoDB Atlas connection string).
2. Create `backend/.env` using `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=replace_with_a_strong_secret_key
   PORT=5000
   ```
3. Run the seed script from `/backend` to create 4 hubs (including 1 non-operational hub) plus seeded customer, delivery agent, and admin accounts:
   ```bash
   cd backend
   node seed.js
   ```
   - **Seeded Customer:** `customer@swiftparcel.in` / `Customer@123` (`role: "customer"`)
   - **Seeded Delivery Agent (set directly in MongoDB):** `agent@swiftparcel.in` / `Agent@123` (`role: "agent"`)
   - **Seeded Admin (set directly in MongoDB):** `yashvi@gmail.com` / `yashvi@007` (`role: "admin"`)

---

## Run Instructions

### Backend (`/backend`)
```bash
cd backend
npm install
npm start
# or: node server.js
```
The Express API runs on `http://localhost:5000` (or the `PORT` configured in `backend/.env`).

### Frontend (`/frontend`)
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000
```
Start the Vite development server:
```bash
cd frontend
npm install
npm run dev
```
Build for production:
```bash
cd frontend
npm run build
```

---

## Richardson Maturity Model (Task 3)

**Level Reached: Level 2 (Resources + HTTP Verbs + Status Codes)**

- Endpoints are modeled as distinct resource URIs (`/api/v1/auth/login`, `/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`) and use semantically appropriate HTTP methods (`GET`, `POST`, `PATCH`) rather than a single RPC endpoint.
- Responses consistently communicate outcomes using standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), reaching Level 2 without Level 3 HATEOAS hypermedia links.

---

## Lazy-Loading Bundle Size Comparison (Task 2)

Measured from `npm run build` inside `/frontend` before and after splitting `AgentPanel` with `React.lazy` and `Suspense`:

| Build Variant | Main JS Bundle File | Main JS Size | Gzip Size | Lazy Chunks |
| :--- | :--- | :--- | :--- | :--- |
| Before lazy loading (eager `AgentPanel`) | `dist/assets/index-B4QHFPox.js` | `178.08 kB` | `57.70 kB` | None |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-BtdFghHt.js` | `199.35 kB` | `62.16 kB` | `AgentPanel-BqYgpbUF.js` (`9.94 kB` / `3.00 kB` gzip), `AdminPanel-DUo0--y3.js` (`17.98 kB` / `4.19 kB` gzip) |

---

## Hub Cache Response-Time Evidence (Task 5b)

Measured for `GET /api/v1/hubs` (60-second TTL `node-cache`, invalidated on `PATCH /api/v1/hubs/:id`):

| Cache Status | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
| :--- | :--- | :--- | :--- | :--- |
| `X-Cache: MISS` (MongoDB query) | `5.44 ms` | `3.79 ms` | `4.41 ms` | `4.55 ms` |
| `X-Cache: HIT` (`node-cache`) | `2.38 ms` | `3.33 ms` | `1.55 ms` | `2.42 ms` |

**Interpretation:** Cache `HIT` responses bypass MongoDB queries and BSON deserialization by serving hubs directly from in-memory RAM, reducing average end-to-end latency by ~47% (and server-side handler execution time from `2.84 ms` to `0.78 ms`).

---

## Multi-Instance Scaling Analysis (Task 5d)

Running 3 backend instances behind a load balancer breaks both in-process `node-cache` and `EventEmitter` because each Node.js process maintains isolated heap memory. When an agent toggles a hub on Instance A (`PATCH /api/v1/hubs/:id`), only Instance A's cache key `hubs:all` is deleted while Instances B and C continue serving stale hub data until their TTL expires; likewise, an `EventEmitter` SMS job only lives inside the instance that handled `POST /api/v1/parcels` and is lost if that process restarts before the 2-second task finishes. To preserve stateless service design—where every backend instance is interchangeable and holds no request-critical or shared state in local memory—replace `node-cache` with a centralized **Redis** cache (shared reads and atomic invalidation across all instances) and replace the in-process `EventEmitter` with a durable message queue such as **BullMQ (Redis)** or **RabbitMQ** processed by dedicated background workers.
