# Clothing Store - Full Stack Application

A complete E-commerce solution featuring a React frontend, Node.js/Express backend, and MySQL database.

## 🛠 Prerequisites

Before running the project, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MySQL Server](https://dev.mysql.com/downloads/mysql/)
- [Git](https://git-scm.com/)

---

## 🚀 Quick Start Instructions

### 1. Database Setup
1. Open your MySQL terminal or GUI (like MySQL Workbench).
2. Execute the SQL scripts located in the `/MySQL` folder in the following order:
   - `1_Tables_(DDL).sql`
   - `4_Inserts.sql`
   - `3_RBAC.sql` (Optional)

### 2. Backend Configuration
1. Navigate to the backend folder:
   ```bash
   cd clothing-backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in `clothing-backend/` with the following content:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=Clothing_Store_DB
   JWT_SECRET=your_jwt_secret_key
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```

### 3. Frontend Configuration
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in `Frontend/` with the following content:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
4. Start the frontend application:
   ```bash
   npm run dev
   ```
5. Open your browser and go to: `http://localhost:5173`

---

## 🔐 Login Credentials

You can use the following accounts to test the application features:

### Admin Account (Full Access)
- **Email:** `rock@store.com`
- **Password:** `admin`
- **Features:** Manage products, view dashboards, track inventory.

### Customer Account
- **Email:** `alice.johnson@gmail.com`
- **Password:** `user`
- **Features:** Browse products, add to cart, wishlist, and checkout.

---

## 📁 Key Features
- **Responsive Storefront**: Optimized for all devices using Tailwind CSS.
- **Product Management**: Full CRUD operations for Admin users.
- **Dynamic Cart & Wishlist**: Real-time updates using React Context.
- **Secure Auth**: JWT-based session management and Bcrypt password encryption.
- **Relational Database**: Structured MySQL schema with Sequelize ORM.
