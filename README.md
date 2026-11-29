# Shopverse – MERN E-Commerce Application

A full-stack e-commerce store built with **MongoDB (Mongoose), Express, React (Vite) and Node.js**, styled with **Bootstrap 5 + Bootstrap Icons only** (no Tailwind, shadcn, Material UI or other CSS frameworks).

* Customers: register/login, browse and search products, filter by category and price, product pages, cart, checkout with shipping address, order placement with stock validation, order history, order details, cancel pending orders.
* Admins: dashboard with statistics, product CRUD with image upload, inventory management, view every customer's orders, update order status.

---

## 1. Demo accounts (created by the seed script)

| Role     | Email               | Password       |
|----------|---------------------|----------------|
| Admin    | `admin@shop.com`    | `Admin@123`    |
| Customer | `customer@shop.com` | `Customer@123` |
| Customer | `jane@shop.com`     | `Jane@1234`    |

The seed script also creates 17 products in 5 categories (including one low-stock and one out-of-stock item for demonstration) and 5 sample orders in different statuses.

---

## 2. Windows setup (step by step)

### 2.1 Install the prerequisites

1. **Node.js 18 or newer (LTS)** – https://nodejs.org . Check in PowerShell or Command Prompt:
   ```
   node -v
   npm -v
   ```
2. **MongoDB** – choose ONE option:
   * **Option A – MongoDB Community Server (local, recommended).** Download from https://www.mongodb.com/try/download/community , run the installer, keep **"Install MongoDB as a Service"** ticked. It then starts automatically on `mongodb://127.0.0.1:27017`.
     Verify the service is running: open *Services* (`Win + R` → `services.msc`) and check **MongoDB Server** is *Running*, or in PowerShell: `Get-Service MongoDB`.
   * **Option B – MongoDB Atlas (cloud, free tier).** Create a cluster at https://www.mongodb.com/atlas , add a database user, allow your IP under *Network Access*, copy the connection string and paste it into `MONGO_URI` in `backend\.env` (see step 2.3).

### 2.2 Unzip the project

Unzip `e-commerce mern.zip` to a folder, e.g. `C:\Projects\e-commerce mern`. (The folder name contains a space – always wrap paths in quotes, as shown below.)

### 2.3 Install dependencies and configure environment files

**Quick way:** double-click `setup.bat`. It runs `npm install` in `backend` and `frontend` and creates the `.env` files from the examples.

**Manual way** (PowerShell or Command Prompt):
```
cd "C:\Projects\e-commerce mern\backend"
copy .env.example .env
npm install

cd "..\frontend"
copy .env.example .env
npm install
```

Edit `backend\.env` if needed:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/mern_ecommerce` | MongoDB connection string (use your Atlas string for Option B) |
| `JWT_SECRET` | placeholder | **Change this** to a long random string |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |
| `TAX_RATE` | `0.08` | 8 % tax |
| `SHIPPING_FLAT` | `10` | Shipping fee |
| `FREE_SHIPPING_THRESHOLD` | `100` | Free shipping above this subtotal |
| `LOW_STOCK_THRESHOLD` | `5` | Stock level treated as "low" |

`frontend\.env` normally needs no changes (`VITE_CURRENCY` / `VITE_LOCALE` control price formatting, e.g. `INR` / `en-IN`).

### 2.4 Seed the database

```
cd "C:\Projects\e-commerce mern\backend"
npm run seed
```
> ⚠️ The seed script **deletes** all users, products and orders in the configured database before inserting demo data.

You should see the counts and the demo accounts printed.

### 2.5 Run the app

**Quick way:** double-click `start.bat` (opens two terminal windows).

**Manual way** – two terminals:
```
:: Terminal 1 – API
cd "C:\Projects\e-commerce mern\backend"
npm run dev

:: Terminal 2 – React app
cd "C:\Projects\e-commerce mern\frontend"
npm run dev
```

* Storefront: http://localhost:5173
* API health check: http://localhost:5000/api/health (should show `"database":"connected"`)

### 2.6 Production build (optional)

```
cd "C:\Projects\e-commerce mern\frontend"
npm run build        :: outputs frontend\dist
npm run preview      :: serves the build locally on http://localhost:4173
```
When the frontend is hosted on a different origin than the API, set `VITE_API_URL` (e.g. `https://api.example.com/api`) and `VITE_SERVER_URL` (`https://api.example.com`) in `frontend\.env` **before** building, and set `CLIENT_URL` in `backend\.env` to the frontend's origin. In production run the API with `npm start`.

### 2.7 Test the API

With the backend running and the database seeded:
```
cd "C:\Projects\e-commerce mern\backend"
npm run test:api
```
This runs 48 checks (auth, validation, role-based access, search/filter, stock validation and rollback, order placement/cancel, admin CRUD, inventory, status updates, dashboard stats) and prints `PASS`/`FAIL` for each. It creates its own throw-away data: one test customer account and a few test orders (all cancelled again, so stock returns to its seeded values). Re-run `npm run seed` any time to reset the database completely.

### 2.8 Troubleshooting (Windows)

| Problem | Fix |
|---|---|
| `Failed to start server: connect ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running. Start the **MongoDB Server** service (`net start MongoDB` in an *Administrator* terminal) or use Atlas. |
| `EADDRINUSE: address already in use :::5000` | Another program uses port 5000. Change `PORT` in `backend\.env` **and** the proxy target in `frontend\vite.config.js`. |
| PowerShell: *running scripts is disabled* | Use Command Prompt, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Images missing on products | Run `npm run seed` again (it regenerates `backend\uploads\seed`). |
| Login says "Cannot reach the server" | The backend isn't running or crashed – check Terminal 1. |
| Atlas: `MongooseServerSelectionError` | Add your IP in Atlas *Network Access* and double-check the username/password in `MONGO_URI`. |

---

## 3. Features in detail

**Customer**
* Register / login (JWT, bcrypt hashing), session restored on reload, protected routes (`/checkout`, `/orders`).
* Home page with hero, category tiles and featured products.
* Catalogue with keyword search, category filter, price range, in-stock toggle, sorting and pagination (all reflected in the URL).
* Product page with stock status, quantity selector, add-to-cart / buy-now and related products.
* Cart with quantity controls (limited to available stock), persisted in `localStorage`, refreshed against the server (prices/stock) when opened.
* Checkout with validated shipping address; **Cash on delivery** is the only payment method (no card processing is implemented).
* Stock is validated **on the server** when the order is placed: stock is reserved with atomic conditional updates, rolled back if any line fails, and restored when an order is cancelled.
* Order history, order details with progress timeline, cancel while *Pending*.

**Admin** (`/admin`, role `admin` only)
* Dashboard: revenue (excl. cancelled), orders, products, customers, 7-day revenue chart, orders by status, recent orders, low-stock alerts.
* Products: create / edit / delete, upload an image (JPG/PNG/WEBP/GIF ≤ 3 MB) or paste an image URL, featured flag.
* Inventory: filter by low/out/in stock, adjust stock with +/- or typing.
* Orders: every customer's orders, filter by status, change status inline, order detail modal. Cancelling restocks items; delivered/cancelled orders are locked.

## 4. REST API

Base URL `http://localhost:5000/api`. Protected endpoints need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | public | API + DB status |
| GET | `/config` | public | Tax / shipping rules |
| POST | `/auth/register` | public | Create customer account |
| POST | `/auth/login` | public | Login, returns JWT |
| GET | `/auth/me` | user | Current user |
| GET | `/products` | public | List (`search, category, minPrice, maxPrice, sort, stock, featured, page, limit`) |
| GET | `/products/categories` | public | Distinct categories |
| GET | `/products/:id` | public | Product details |
| POST | `/products` | admin | Create product |
| PUT | `/products/:id` | admin | Update product |
| PATCH | `/products/:id/stock` | admin | Set stock |
| DELETE | `/products/:id` | admin | Delete product |
| POST | `/products/upload` | admin | Upload image (multipart field `image`) |
| POST | `/orders` | user | Place order (validates and reserves stock) |
| GET | `/orders/my` | user | My orders |
| GET | `/orders/:id` | owner/admin | Order details |
| PUT | `/orders/:id/cancel` | owner | Cancel a pending order |
| GET | `/orders` | admin | All orders (`status, page, limit`) |
| PUT | `/orders/:id/status` | admin | Update status |
| GET | `/admin/stats` | admin | Dashboard statistics |

Errors are always JSON: `{ "message": "...", "errors": [{ "field", "message" }] }`.

## 5. Project structure

```
e-commerce mern/
├── backend/
│   ├── config/        env.js, db.js
│   ├── controllers/   auth, product, order, admin
│   ├── middleware/    auth (JWT + roles), validate, upload (multer), error (centralized)
│   ├── models/        User, Product, Order
│   ├── routes/        authRoutes, productRoutes, orderRoutes, adminRoutes
│   ├── scripts/       seed.js, seedData.js, apiTest.js
│   ├── utils/         ApiError, asyncHandler, generateToken, files
│   ├── uploads/       uploaded + seed product images
│   ├── server.js
│   └── package.json, .env.example
├── frontend/
│   ├── public/        favicon, placeholder image
│   ├── src/
│   │   ├── components/  Navbar, Footer, ProductCard, Modal, ProtectedRoute, ...
│   │   ├── context/     AuthContext, CartContext, ToastContext
│   │   ├── pages/       customer pages + pages/admin
│   │   ├── services/    axios instance + endpoint helpers
│   │   ├── assets/
│   │   ├── App.jsx, main.jsx, styles.css
│   └── package.json, vite.config.js, .env.example
├── setup.bat, start.bat
└── README.md, .gitignore
```

## 6. Technical notes and limitations

* Password hashing uses **`bcryptjs`** (the pure-JavaScript implementation of the bcrypt algorithm, cost factor 12) so installation never needs native build tools on Windows.
* Only Cash on Delivery is available; there is no payment gateway.
* The cart lives in the browser (`localStorage`); orders and stock are authoritative on the server.
* Stock reservation uses atomic conditional updates rather than multi-document transactions, so it works on a standalone local MongoDB (transactions require a replica set).
* Seed product images are generated SVG illustrations that use emoji; they render in colour in browsers that have an emoji font (Windows, macOS, Android, iOS).
"# e-commerce-mern" 
