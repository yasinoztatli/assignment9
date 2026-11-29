# Reading List (MongoDB + Express + React)

Full-stack reading list application backed by MongoDB 8 (via Docker Compose), Express 5, Mongoose, and a React (Vite) frontend.

## Prerequisites

- Node.js (v20.6+ for built-in `--env-file` support)
- Docker Desktop (with Docker Compose)

## Setup & Running Locally

### 1. Start MongoDB with Docker Compose

From the repository root:

```bash
docker compose up -d
```

### 2. Configure and Seed the Backend

```bash
cd server
cp .env.example .env
npm install
npm run seed
```

> On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Default `server/.env` values:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
```

Start the API server:

```bash
npm start
```

Or run in watch mode during development:

```bash
npm run dev
```

### 3. Configure and Start the Frontend

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Overview

### Authors
- `GET /api/authors` — List all authors sorted alphabetically
- `GET /api/authors/:id` — Get a single author by ID
- `POST /api/authors` — Create an author (`name`, optional `born`)
- `PATCH /api/authors/:id` — Update an author
- `DELETE /api/authors/:id` — Delete an author (returns `409` if the author still has books)

### Books
- `GET /api/books` — List books with populated `author` (`{ id, name }`), pagination (`X-Total-Count` header), and query filters:
  - `q`, `genre`, `read`, `author`, `tag`, `sort` (`title`, `year`, `rating`, `createdAt`), `order` (`asc`, `desc`), `page`, `limit` (1–50, default 10)
- `GET /api/books/:id` — Get a single book by ID
- `POST /api/books` — Create a book
- `PUT /api/books/:id` — Replace a book (missing optional fields reset to defaults)
- `PATCH /api/books/:id` — Partially update a book
- `DELETE /api/books/:id` — Delete a book

### Statistics
- `GET /api/stats` — Aggregated counts (`total`, `read`, `unread`), `averageRating`, and `byGenre` breakdown computed via MongoDB aggregation pipeline.

## Stopping MongoDB

```bash
docker compose down
```

Data is persisted in the `mongo_data` Docker volume across container and server restarts.