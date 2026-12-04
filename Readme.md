# Cartly - E-Commerce & Order Management System

A full stack MERN application (Capstone theme 3: **E-Commerce & Order Management System**).
Customers browse and buy products, sellers manage their catalogue and orders, and admins oversee the whole platform.

- **Live frontend:** _add your Vercel link here_
- **Live backend (API):** _add your Render link here_
- **GitHub repository:** _add your repo link here_

## Features

**Required by the theme**
- Signup, login, logout with JWT access + refresh tokens (refresh-token rotation)
- Role-based access control: customer, seller, admin
- Product listing, category management (admin CRUD)
- Search, filters (category, price range, in stock), sorting and pagination
- Shopping cart and **wishlist**
- Checkout, order history, order tracking and cancellation (stock is restored)
- Seller and admin product and order management

**Extra features (beyond the minimum)**
1. **Product reviews and ratings** (one review per customer, average rating shown on every product, sort by top rated)
2. **Real-time notifications** with Socket.IO (new orders for sellers, status changes for customers, low-stock alerts)
3. **Sales analytics dashboard** (revenue by day, best sellers, inventory value per category, low stock list)
4. Inventory management with automatic low-stock alerts
5. Orders are split per seller automatically, with a validated status flow
   (Pending > Confirmed > Shipped > Delivered, or Cancelled)

**Validation:** Joi on the backend, matching rules on every frontend form. Errors are shown inline and as toasts.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, Vite, plain CSS, Socket.IO client |
| Backend | Node.js, Express, Joi, JWT, bcrypt, Helmet, rate limiting, Socket.IO |
| Database | MongoDB with Mongoose |
| Testing | Jest + Supertest (59 tests), Thunder Client collection for manual API testing |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project structure

```
.
├── backend/              Express API
│   ├── src/              models, controllers, routes, services, middleware, sockets
│   ├── scripts/seed.js   demo data
│   ├── tests/            Jest test suites
│   ├── thunder-client/   Thunder Client collection + environment (API testing)
│   └── docs/             API.md, ARCHITECTURE.md
├── frontend/             React app (Vite)
│   └── src/              pages, components, context (auth, shop, toast), api.js
├── render.yaml           optional Render blueprint (backend only)
├── DEPLOYMENT.md         step by step deployment guide
└── Readme.md
```

## Run it locally

Prerequisites: Node.js 18+ and MongoDB (local install or a free MongoDB Atlas cluster).

**1. Backend**
```bash
cd backend
npm install
cp .env.example .env        # then edit MONGO_URI and the two JWT secrets
npm run seed                # loads demo users, categories, products, orders, reviews
npm run dev                 # API on http://localhost:5000
```

**2. Frontend** (new terminal)
```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm run dev                 # app on http://localhost:5173
```

**3. Demo accounts** (password for all: `Password@123`)

| Role | Email |
|---|---|
| Admin | admin@shop.test |
| Seller | seller1@shop.test, seller2@shop.test |
| Customer | customer1@shop.test, customer2@shop.test, customer3@shop.test |

**Run the tests**
```bash
cd backend && npm test
```

## Testing the API with Thunder Client

1. Install the **Thunder Client** extension in VS Code.
2. Open Thunder Client > **Collections** > menu (⋯) > **Import** and choose
   `backend/thunder-client/thunder-collection_ecommerce-api.json`.
3. Open **Env** > menu > **Import** and choose `backend/thunder-client/thunder-environment_local.json`,
   then select it as the active environment. Change `baseUrl` to your Render URL to test production.
4. Run the **Login** requests first. They save the tokens (`adminToken`, `sellerToken`, `customerToken`...) into the environment automatically.
5. Requests are grouped in folders (Auth, Products, Cart, Wishlist, Orders, Reports...). Run
   *My products* or *Create product* to fill `productId`, and *List categories* to fill `categoryId`.

## Documentation

- [API reference](backend/docs/API.md)
- [Architecture](backend/docs/ARCHITECTURE.md)
- [Deployment guide](DEPLOYMENT.md)

## Database schema (summary)

| Collection | Key fields |
|---|---|
| users | name, email (unique), passwordHash, role, isActive, address |
| categories | name (unique), slug (unique), description, isActive |
| products | name, description, priceCents, category, seller, stock, lowStockThreshold, imageUrl, ratingAvg, ratingCount, soldCount, isActive |
| carts | user (unique), items[{ product, quantity }] |
| wishlists | user (unique), products[] |
| reviews | product, user, rating (1-5), comment (unique per product + user) |
| orders | checkoutId, customer, seller, items[], totals, status, statusHistory[], delivery, payment |
| refreshtokens | user, token hash, expiry, revoked |

Money is stored as integer cents to avoid floating-point errors.

## Authentication flow

1. `POST /auth/login` returns a short-lived **access token** (15 min) and a **refresh token** (7 days).
2. The frontend sends the access token as `Authorization: Bearer ...` on every request.
3. When it expires, the frontend silently calls `POST /auth/refresh`, which rotates the refresh token, and retries the request.
4. `POST /auth/logout` revokes the refresh token.
