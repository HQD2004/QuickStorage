# QuickStorage

QuickStorage is a Next.js MVP for a multi-tenant SaaS inventory management app. It includes separate company and user accounts, JWT cookie authentication, tenant-scoped inventory CRUD, search, filtering, pagination, and a responsive dashboard.

## Stack

- Next.js App Router
- React and TypeScript
- Tailwind CSS
- MongoDB Atlas
- JWT authentication with hashed passwords
- Vercel-friendly route handlers for REST APIs

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example`:

   ```bash
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.example.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=inventoryflow
   JWT_SECRET=replace-with-a-long-random-secret
   ```

3. Run the app:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## REST API

- `POST /api/auth/signup`
- `POST /api/auth/join`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/inventory`
- `POST /api/inventory`
- `PUT /api/inventory/:inventoryId`
- `DELETE /api/inventory/:inventoryId`

Companies use a unique workspace code. Users are stored separately from companies and are unique by `companyId + email`, allowing multiple users to log in to the same company with their own credentials.

All inventory API queries are scoped by the authenticated company ID. The MongoDB indexes include a unique compound index on `companyId + inventoryId` so different companies can use the same item identifier without sharing data.

Inventory items include `inventoryId`, `name`, `description`, `stockQuantity`, `price`, `discontinued`, `createdAt`, and `updatedAt`.
