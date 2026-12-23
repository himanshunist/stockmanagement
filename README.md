# StockPilot — Smart Inventory Management System

StockPilot is a full-stack MERN inventory management application for small businesses. It helps track products, manage suppliers, record stock-in/stock-out movements, monitor low-stock alerts, and review inventory history from a clean dashboard.

## Problem Statement and Objectives

Small businesses often track inventory in spreadsheets or ad-hoc notes, which makes it easy to lose track of stock levels, oversell products, and miss reorder points.

StockPilot addresses this by providing:
- A single source of truth for product inventory in MongoDB.
- Safe stock-in and stock-out workflows with movement history.
- Low-stock visibility based on reorder levels.
- A dashboard with real inventory metrics and charts.

## Features

- **Dashboard**: Active products, total units, inventory value (based on unit cost), low-stock count, recent movements, category stock chart, 14-day movement trend, and restock list.
- **Products**: Create, view, edit, archive/delete safely, search by name/SKU, filter by category and stock status, sort, and paginate.
- **Stock Management**: Stock In and Stock Out forms with validation, reason tracking, reference/notes, and duplicate-submit protection.
- **Movement History**: Auditable IN/OUT records with previous/new quantities, filters by product/type/date range, and pagination.
- **Suppliers**: Create, view, edit, list, and safely delete suppliers (deletion blocked when products are linked).
- **Low Stock Alerts**: Dedicated page showing products at/below reorder level with quick "Stock in" action.
- **Settings**: Basic local browser preferences.
- **UX**: Responsive layout, collapsible sidebar, loading/empty/error states, confirmations, toast notifications.

## Tech Stack

### Frontend
- React 19 + Vite 6
- React Router 7
- Tailwind CSS 3
- Axios
- Recharts
- Lucide React
- Vitest + React Testing Library

### Backend
- Node.js + Express 4
- MongoDB + Mongoose 8
- express-validator
- helmet, cors, morgan, dotenv
- Vitest + Supertest + mongodb-memory-server (tests)

## Architecture and Request Flow

```text
React (Vite) UI
  -> Axios service layer (client/src/services)
    -> Express routes (/api/*)
      -> Validators + middleware
        -> Controllers
          -> Services (business rules)
            -> Mongoose models
              -> MongoDB
```

### Key design decisions
- **Database is the source of truth** for quantities and dashboard stats.
- **Stock changes are atomic** using MongoDB transactions (`session.withTransaction`) and atomic conditional updates (`findOneAndUpdate` with quantity guards).
- **Overselling prevention**: stock-out uses a conditional update (`quantity >= requested`) so concurrent requests cannot reduce stock below zero.
- **History preservation**: every successful stock operation creates one `StockMovement` record. Product deletion archives products when movement history exists.
- **Validation**: request validation (express-validator) + schema validation (Mongoose) + centralized error handler.

### MongoDB transaction note
The stock service uses MongoDB transactions for atomic "update product + create movement" operations. Transactions require a MongoDB **replica set** (or Atlas).

- **MongoDB Atlas**: transactions work by default.
- **Local MongoDB**: run as a replica set (example below) for full transactional behavior.
- If transactions are unavailable, the service falls back to an atomic conditional quantity update with compensating rollback for movement-write failures. This prevents overselling but is not a full substitute for replica-set transactions; use a replica set for production-like guarantees.

## Project Structure

```text
stockmanage/
  client/
    src/
      components/
      layouts/
      pages/
      services/
      utils/
      test/
      App.jsx
      main.jsx
      index.css
    .env.example
    package.json
    vite.config.js
  server/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      services/
      utils/
      validators/
      app.js
      server.js
    tests/
    .env
    package.json
    vitest.config.js
  screenshots/
  .env.example
  .gitignore
  README.md
```

## Prerequisites

- Node.js 18+ (tested with Node v24.13.0)
- npm 9+ (tested with npm 11.6.2)
- MongoDB 6+ (local or Atlas). Replica set recommended for transaction support.

## Setup

### 1. Install dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure environment variables

Create `server/.env` (a local example is included) based on `.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/stockpilot
CLIENT_URL=http://localhost:5173
```

Create `client/.env` based on `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. MongoDB setup

#### Option A: MongoDB Atlas (recommended)
Use your Atlas connection string as `MONGODB_URI`.

#### Option B: Local MongoDB (standalone)
```bash
# Start MongoDB (varies by OS/install)
# Then use:
MONGODB_URI=mongodb://localhost:27017/stockpilot
```

#### Option C: Local replica set (recommended for transactions)
```bash
mongod --replSet rs0 --dbpath <your-db-path>
# In mongosh:
rs.initiate()
```
Then set:
```env
MONGODB_URI=mongodb://localhost:27017/stockpilot?replicaSet=rs0
```

## Run the Application

Open two terminals.

```bash
# Terminal 1 - backend
cd server
npm run dev
```

```bash
# Terminal 2 - frontend
cd client
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

## API Endpoints

Base URL: `http://localhost:5000/api`

### Health
- `GET /health` — API status

### Products
- `GET /products` — List products (supports `page`, `limit`, `search`, `category`, `stockStatus`, `sortBy`, `sortOrder`)
- `GET /products/categories` — List distinct categories
- `GET /products/:id` — Get product by ID
- `POST /products` — Create product
- `PUT /products/:id` — Update product
- `DELETE /products/:id` — Delete/archive product

Example:
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "sku": "ELEC-001",
    "category": "Electronics",
    "unitCost": 12.5,
    "sellingPrice": 24.99,
    "quantity": 30,
    "reorderLevel": 10
  }'
```

### Suppliers
- `GET /suppliers`
- `GET /suppliers/:id`
- `POST /suppliers`
- `PUT /suppliers/:id`
- `DELETE /suppliers/:id` (blocked when products are linked)

Example:
```bash
curl -X POST http://localhost:5000/api/suppliers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Supplies",
    "contactPerson": "Jane Doe",
    "email": "jane@acme.com",
    "phone": "+1-555-0100",
    "address": "123 Main St, Springfield"
  }'
```

### Stock
- `POST /stock/in` — Add stock
- `POST /stock/out` — Remove stock
- `GET /stock/movements` — List movements (`productId`, `type`, `startDate`, `endDate`, `page`, `limit`)

Stock in example:
```bash
curl -X POST http://localhost:5000/api/stock/in \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "<PRODUCT_ID>",
    "quantity": 5,
    "reason": "Purchase",
    "reference": "PO-1001"
  }'
```

Stock out example:
```bash
curl -X POST http://localhost:5000/api/stock/out \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "<PRODUCT_ID>",
    "quantity": 2,
    "reason": "Sale"
  }'
```

### Dashboard
- `GET /dashboard` — Aggregated stats, category totals, 14-day trends, recent movements, restock list

## Testing

### Backend tests (Vitest + Supertest + mongodb-memory-server)
```bash
cd server
npm test
```

Covers:
- Product create/validation/duplicate SKU/update/list/search/filter
- Stock in/out success, oversell rejection, invalid quantities
- Movement recording and filtering
- Invalid IDs / missing resources
- Supplier validation and delete protection
- Dashboard stats from persisted data

### Frontend tests (Vitest + React Testing Library)
```bash
cd client
npm test
```

### Build check
```bash
cd client
npm run build
```

## Test Results (actual run)

- **Server tests**: `1 passed` test file, `18 passed` tests (Vitest + Supertest, mongodb-memory-server replica set).
- **Client tests**: `1 passed` test file, `3 passed` tests (Vitest + React Testing Library).
- **Client build**: successful production build (`vite build`).

> If you re-run tests, paste your latest output here to keep this section current.

## Screenshots

Add screenshots to the `screenshots/` folder and reference them here:

- `screenshots/dashboard.png` — Dashboard overview
- `screenshots/products.png` — Product list and modal
- `screenshots/stock.png` — Stock in/out workflow
- `screenshots/movements.png` — Movement history
- `screenshots/suppliers.png` — Suppliers page

## Code0 Usage Documentation (to be completed with your actual interactions)

Do not fabricate Code0 usage. Record real Code0 interactions during your development/review. Use the template below.

### 1) Task performed
- **What I asked Code0 to help with:**
- **What Code0 suggested or changed:**
- **How I independently verified the implementation:**
- **Final outcome and any changes I made:**

### 2) Task performed
- **What I asked Code0 to help with:**
- **What Code0 suggested or changed:**
- **How I independently verified the implementation:**
- **Final outcome and any changes I made:**

### 3) Task performed
- **What I asked Code0 to help with:**
- **What Code0 suggested or changed:**
- **How I independently verified the implementation:**
- **Final outcome and any changes I made:**

Suggested genuine tasks to perform with Code0 (pick 3–5 and document what actually happened):
- Ask Code0 to explain the stock transaction + atomic update flow and identify edge cases; verify by running stock tests.
- Ask Code0 to add one more backend test (e.g., concurrent-style stock-out or date-range movement filter) and verify it passes.
- Ask Code0 to review the product form UX/accessibility and apply a small improvement; verify manually in the browser.
- Ask Code0 to help troubleshoot a local MongoDB replica-set/connection issue; verify by starting the server and hitting `/api/health`.
- Ask Code0 to propose a refactor for dashboard aggregation and confirm results match seeded data.

## Known Limitations

- No authentication/role-based access (optional per spec; not implemented).
- Stock product selector loads up to 100 active products (sufficient for demo; can be upgraded to server-side search/autocomplete).
- Settings are stored in browser localStorage (not persisted in DB).
- Local MongoDB must run as a replica set for full transaction guarantees; fallback mode is documented but not a full transactional replacement.
- The production bundle includes a large Recharts chunk (build warning only).

## Future Improvements

- Authentication and role permissions (admin/staff).
- Product barcode/QR support and bulk import/export (CSV).
- Purchase orders and supplier restock workflows.
- Server-side product search in stock form (typeahead).
- More granular audit metadata (user, IP, device) for movements.
- CI pipeline and deployment (Docker + hosted MongoDB + static frontend).

## Safety Notes

- No secrets are committed. `.env` files are ignored by Git.
- Use `.env.example` files as templates.
- API errors are sanitized; stack traces are not exposed in production mode.
