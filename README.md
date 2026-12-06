# Reading List — Full-Stack App with JWT Auth & Ownership

A full-stack reading list tracker built with **MongoDB, Express, and React**, featuring JWT authentication, per-user book ownership, user-scoped statistics, and role-based access control (RBAC) for authors.

## Features

- **Authentication:** User registration (`POST /api/auth/register`), login (`POST /api/auth/login`), and session hydration (`GET /api/me`) using `bcrypt` (cost 12) and HS256 JWTs.
- **Book Ownership:** Every book belongs to an `owner` (`User` ObjectId). Users can only list, view, update, and delete their own books; accessing another user's book returns `403 Forbidden`.
- **Per-Owner Uniqueness:** Compound unique index on `{ owner, title, author }` allows different users to track the same book independently.
- **Role-Based Access Control:** Authenticated users can read authors, while creating, updating, and deleting authors requires the `admin` role (`requireRole('admin')`).
- **User-Scoped Statistics:** `GET /api/stats` aggregates reading progress, average rating, and genre counts scoped to the authenticated user.
- **Request Logging & Validation:** Custom `requestLogger` and `validateId` middleware on all `:id` routes.
- **Frontend Auth Flow:** React Router with `AuthContext`, `ProtectedRoute`, `/login`, `/register`, automatic Bearer token injection, and `401` session-expiration handling.

## Environment Variables

### Server (`server/.env`)

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
JWT_SECRET=replace-with-a-random-string-at-least-32-chars-long
JWT_EXPIRES_IN=1h
SEED_PASSWORD=password123
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=adminpassword123
```

### Client (`client/.env`)

```env
VITE_API_URL=http://localhost:3000
```

## Setup & Running Locally

1. **Start MongoDB** (via Docker Compose or local service):
   ```bash
   docker compose up -d
   ```

2. **Install dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

3. **Seed the database** (creates `alice@example.com`, `bob@example.com`, an admin account, 5 authors, and 12 books split between Alice and Bob):
   ```bash
   cd server
   node --env-file=.env seed.js
   ```

4. **Start the backend:**
   ```bash
   cd server
   npm run dev
   ```

5. **Start the frontend:**
   ```bash
   cd client
   npm run dev
   ```

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT + user |
| `GET` | `/api/me` | Auth | Return the current authenticated user |
| `GET` | `/api/authors` | Auth | List all authors |
| `GET` | `/api/authors/:id` | Auth | Get a single author |
| `POST` | `/api/authors` | Admin | Create an author |
| `PATCH` | `/api/authors/:id` | Admin | Update an author |
| `DELETE` | `/api/authors/:id` | Admin | Delete an author (if no books reference them) |
| `GET` | `/api/books` | Auth (Owner) | List, filter, sort, and paginate own books |
| `GET` | `/api/books/:id` | Auth (Owner) | Get a single owned book |
| `POST` | `/api/books` | Auth (Owner) | Create a book owned by the current user |
| `PUT` | `/api/books/:id` | Auth (Owner) | Replace an owned book |
| `PATCH` | `/api/books/:id` | Auth (Owner) | Partially update an owned book |
| `DELETE` | `/api/books/:id` | Auth (Owner) | Delete an owned book |
| `GET` | `/api/stats` | Auth (Owner) | Aggregated reading stats for the current user |