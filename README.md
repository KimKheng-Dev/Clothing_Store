# Clothing Store

A full-stack online clothing store with a React storefront, an Express API and a MySQL database. Customers can browse products, place orders and follow their status. Admins manage products and orders.

![Shop page with product photos](docs/screenshots/shop.png)

| Order confirmation | Admin orders |
|---|---|
| ![Order confirmation page](docs/screenshots/order-confirmation.png) | ![Admin order list](docs/screenshots/admin-orders.png) |

## Highlights

- **No overselling.** Checkout runs in one database transaction and locks the stock it sells. A test sends 8 buyers after the last item at once, and exactly one succeeds.
- **Prices come from the server.** The API ignores prices sent by the browser. If a price changed while an item was in the cart, the customer sees the new total before ordering.
- **Order history is never lost.** Deleted products are archived, and foreign keys stop MySQL from removing anything that has been sold.
- **Tested against real MySQL.** 47 API tests cover sign-in, permissions, products, checkout and simultaneous orders.

## Features

**Customers**
- Browse, search, filter and sort products
- See best sellers, overall or by category
- Keep a cart that survives a page reload, and mark favorites
- Register, sign in, check out and view past orders

**Admins**
- Create, edit and archive products with sizes, colors, prices and stock
- View all orders and move them from Pending to Delivered
- Cancel orders, which returns the items to stock

**Security**
- Passwords hashed with bcrypt, and JWT sign-in with separate customer and admin access
- Every request body validated with Zod
- Repeated failed logins blocked for 15 minutes

## Built with

| Part | Tools |
|---|---|
| Frontend | React 19, React Router, Tailwind CSS 4, Vite |
| Backend | Node.js, Express 5, Sequelize, Zod |
| Database | MySQL 8 |
| Tests | Node.js test runner |

## How it works

```
React app ── JSON over HTTP ──> Express API ── Sequelize ──> MySQL

A request passes through:
route → sign-in and validation → controller → service (business rules) → database
```

```text
Frontend/src/
  pages/          Storefront, account and admin pages
  components/     Shared interface parts
  context/        Cart and favorites
  lib/            API helper
clothing-backend/
  routes/         API addresses
  middleware/     Sign-in, validation, rate limits, errors
  controllers/    Read the request, send the response
  services/       Checkout, orders, products and ranking
  models/         Database tables
  validation/     Rules for request data
  tests/          API tests
MySQL/            Table, demo data, report and role scripts
```

## Run it locally

You need [Node.js](https://nodejs.org/) 20.10 or newer and MySQL 8. The commands below are for PowerShell.

### 1. Create the database

In MySQL Workbench, run these scripts in order:

1. `MySQL/1_Tables_(DDL).sql` creates the database and its tables.
2. `MySQL/4_Inserts.sql` adds the demo data. Select `Clothing_Store_DB` first.

If you have an older copy of the database without a `deletedAt` column in `Products`, drop it and run both scripts again. This erases its data.

### 2. Start the API

```powershell
cd clothing-backend
npm install
Copy-Item .env.example .env
```

Open `.env` and set `DB_PASSWORD` to your MySQL password and `JWT_SECRET` to a long random value. This command creates one:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then start the API at `http://localhost:5000`:

```powershell
npm run dev
```

### 3. Start the website

In a second terminal:

```powershell
cd Frontend
npm install
Set-Content .env "VITE_API_URL=http://localhost:5000/api"
npm run dev
```

Open the address it prints, normally `http://localhost:5173`.

### Demo accounts

These accounts come from the demo data and are for local use only.

| Role | Email | Password |
|---|---|---|
| Customer | `alice.johnson@gmail.com` | `user` |
| Admin | `rock@store.com` | `admin` |

## Run the tests

```powershell
cd clothing-backend
npm test
```

The tests need MySQL running and use the connection settings in `clothing-backend/.env`. The MySQL user must be allowed to create databases. Each run **drops and recreates** a separate database called `clothing_store_test` and never touches `Clothing_Store_DB`.

## API

All addresses start with `/api`. Errors are returned as `{ "message": "..." }`.

| Method | Address | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Anyone | Create a customer account |
| POST | `/auth/login` | Anyone | Sign in and get a token |
| GET | `/auth/me` | Signed in | Check the current token |
| GET | `/products`, `/products/:id` | Anyone | View products |
| GET | `/ranking?category=Men` | Anyone | Top 5 best sellers; category is optional |
| POST | `/checkout` | Customer | Place an order |
| GET | `/orders`, `/orders/:id` | Customer | View own orders |
| GET, POST | `/admin/products` | Admin | List or create products |
| GET, PUT, DELETE | `/admin/products/:id` | Admin | View, edit or archive a product |
| GET | `/admin/orders`, `/admin/orders/:id` | Admin | View all orders |
| PATCH | `/admin/orders/:id/status` | Admin | Move an order to its next status |

## Current limits

- No real payment is taken, so every payment stays "Pending".
- The admin users page and the language menu are placeholders.
- The `Inventory` and `Suppliers` tables are used only by the SQL scripts. The store uses the stock saved on each product variant.

## Optional SQL scripts

- `MySQL/2_Complex_SQL_Queries.sql` contains sales and stock reports.
- `MySQL/3_RBAC.sql` demonstrates MySQL roles. It creates database users with simple example passwords, so don't run it on a shared server.
