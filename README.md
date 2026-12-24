# Clothing Store

A full stack clothing storefront with a React client, Express API, and MySQL data store. The project demonstrates a product catalog, customer registration and login, cart and favorites state, and an admin product management flow.

## Technology

- **Frontend:** React 19, JavaScript, Vite, React Router, Tailwind CSS 4, Keen Slider, React Toastify
- **Backend:** Node.js (ES modules), Express 5, REST-style JSON endpoints, Zod validation
- **Database:** MySQL with Sequelize ORM and `mysql2`
- **Authentication:** JWT bearer tokens; bcrypt password hashing
- **Development:** npm, Nodemon, ESLint

## Architecture

The frontend in `Frontend/` provides the storefront and calls the API. React Context providers in `Frontend/src/context/` hold cart and favorites state. The backend in `clothing-backend/` exposes routes and controllers, checks JWTs for protected operations, and uses Sequelize models and associations to access MySQL. SQL schema and sample data scripts are in `MySQL/`.

```
Browser (React / Vite)
        | HTTP JSON requests
        v
Express API (auth, products, checkout)
        | Sequelize
        v
MySQL (products, variants, customers, employees, orders)
```

## Features

- Browse the catalog, view product details, and see a top-five ranking based on order-item quantities.
- Register and sign in as a customer; sign-in issues a JWT. Passwords are hashed with bcrypt, and repeated failed logins are blocked.
- Request validation with Zod, and consistent JSON errors (`{ "message": "..." }`).
- Keep cart and favorites in shared React Context state.
- Admin product list, create, edit, and delete operations protected by an admin-role JWT check. Deleting archives the product, so past orders keep their items.
- Checkout endpoint requires a valid JWT.

**Current implementation note:** checkout is a demo stub. It checks the submitted cart and returns a generated mock order ID; it does not save an order or decrement inventory. Admin users and orders screens are placeholders.

## Requirements

- Node.js 18 or newer and npm
- MySQL Server
- Git (optional, for cloning)

## Run locally

### 1. Create and seed the database

Create the `Clothing_Store_DB` database in MySQL, then run these scripts from the repository root using MySQL Workbench or the MySQL CLI, in order:

1. `MySQL/1_Tables_(DDL).sql`
2. `MySQL/4_Inserts.sql`

If you created the database before products could be archived (no `deletedAt` column), drop `Clothing_Store_DB` and run both scripts again. This erases its data.

The RBAC script is optional and defines MySQL database roles/users; the application itself uses JWT roles for API authorization. Review the script before running it because it creates database users and grants privileges.

### 2. Configure and start the API

```powershell
cd clothing-backend
npm install
```

Create `clothing-backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=Clothing_Store_DB
JWT_SECRET=replace_with_a_long_random_secret
```

Start the server:

```powershell
npm run dev
```

The API connects to MySQL before listening on `http://localhost:5000`.

### 3. Configure and start the frontend

In a second terminal:

```powershell
cd Frontend
npm install
```

Create `Frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start Vite and open the URL it prints (normally `http://localhost:5173`):

```powershell
npm run dev
```

## Run the API tests

The tests need a running MySQL server. They use the connection settings from `clothing-backend/.env`, but **drop and recreate their own database**, `clothing_store_test`; they never touch `Clothing_Store_DB`.

```powershell
cd clothing-backend
npm test
```

## Demo accounts

The SQL seed data is intended to provide demo accounts. The previously documented credentials are:

- Admin: `rock@store.com` / `admin`
- Customer: `alice.johnson@gmail.com` / `user`

Verify these against your local seed data before recording or sharing; credentials can differ if the database was seeded or changed separately.

## Project map

```text
Frontend/src/pages/          Storefront, account, cart, and admin pages
Frontend/src/components/     Shared layout, navigation, checkout UI
Frontend/src/context/        Cart and favorites providers
clothing-backend/routes/     API route definitions
clothing-backend/controllers/ Request handling
clothing-backend/services/   Product transactions and ranking
clothing-backend/validation/ Request schemas
clothing-backend/tests/      API tests
clothing-backend/models/     Sequelize models and relationships
clothing-backend/middleware/ Authorization, validation, rate limits, errors
MySQL/                       Schema, seed, query, and RBAC scripts
```

## Known setup detail

The backend uses `sequelize.sync()` at startup. The SQL scripts are the documented way to create and seed the demo database; keep model definitions and SQL schema aligned when changing the data model.
