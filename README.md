# Reading List (MongoDB + Express + React)

Full-stack Reading List application backed by MongoDB 8 (Docker Compose), Express 5, Mongoose, and a React (Vite) frontend.

## Prerequisites

- **Node.js** (v20.6+ LTS, for built-in `--env-file` and `--watch` support)
- **Docker Desktop** (with Docker Compose)

## Setup & Running Locally

### 1. Start MongoDB (Port `27017`)

From the repository root:

```bash
docker compose up -d
```

MongoDB is bound only to `127.0.0.1:27017` and persists data in a named Docker volume (`mongo_data`). View logs with `docker compose logs -f`.

### 2. Configure, Seed, and Start the Backend (Port `3000`)

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm start
```

> On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Use `npm run dev` for watch mode (`node --watch`).

Environment variables (`server/.env.example`):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | Express server port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Single allowed CORS origin |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` | MongoDB connection string |

`npm run seed` clears both collections, inserts 5 authors and 12 books across 5 genres (including rated/unrated books and tags), and disconnects cleanly.

### 3. Configure and Start the Frontend (Port `5173`)

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Environment variable (`client/.env.example`): `VITE_API_URL=http://localhost:3000`. Open `http://localhost:5173` in the browser.

### Stopping MongoDB

```bash
docker compose down
```

Data persists in `mongo_data` across restarts; `docker compose down -v` removes the volume as well.

## File Organization

```text
/
├─ compose.yaml                 # MongoDB 8 service, 127.0.0.1:27017, named volume
├─ .gitignore                   # Excludes node_modules, .env, build outputs
├─ README.md
├─ server/
│  ├─ models/
│  │  ├─ toJSONTransform.js     # Shared toJSON transform (_id -> id, removes __v)
│  │  ├─ Author.js              # Author schema, validation, unique name index
│  │  └─ Book.js                # Book schema, rating/tags validators, case-insensitive unique index
│  ├─ server.js                 # Express 5 app, connect-before-listen, routes, error translator
│  ├─ seed.js                   # Idempotent seed script (5 authors, 12 books)
│  ├─ .env.example
│  ├─ package.json
│  └─ package-lock.json
└─ client/
   ├─ src/
   │  ├─ api/
   │  │  ├─ request.js          # Shared Fetch helper
   │  │  ├─ authors.js          # Author API calls
   │  │  └─ books.js            # Book & stats API calls (reads X-Total-Count)
   │  ├─ components/
   │  │  ├─ AuthorsPanel.jsx    # Add/delete authors, shows 409 conflicts
   │  │  ├─ BookForm.jsx        # Add/edit book, author select, tags, validation details
   │  │  ├─ BookList.jsx        # Populated author names, tags, actions, pagination
   │  │  ├─ FilterBar.jsx       # Search, author, genre, read, tag, sort, order controls
   │  │  └─ StatsPanel.jsx      # Library statistics panel
   │  ├─ App.jsx                # State coordination, AbortController, empty-page handling
   │  ├─ App.css
   │  └─ main.jsx
   ├─ .env.example
   ├─ index.html
   └─ package.json
```

## API Overview & Rating Sort Behavior

- **Authors:** `GET /api/authors`, `GET /api/authors/:id`, `POST /api/authors`, `PATCH /api/authors/:id`, `DELETE /api/authors/:id`
- **Books:** `GET /api/books`, `GET /api/books/:id`, `POST /api/books`, `PUT /api/books/:id`, `PATCH /api/books/:id`, `DELETE /api/books/:id`
- **Stats:** `GET /api/stats`

**Sorting by `rating` with unrated books:** Unrated books store `rating: null`. In MongoDB's BSON comparison order, `Null` sorts lower than `Number` (`1`–`5`). Therefore, `sort=rating&order=asc` places unrated books **first** (before `1`-star books), and `sort=rating&order=desc` places unrated books **last** (after the lowest-rated books).

## Testing Evidence

### `curl --include` Output

#### 1. `GET /api/stats` (before change)

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 129
ETag: W/"81-GWEtdjFDbY4cpEuGRfRphQHxiuE"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":12,"read":7,"unread":5,"averageRating":4.43,"byGenre":{"history":1,"fantasy":5,"fiction":2,"science":2,"non-fiction":2}}
```

#### 2. `GET /api/books?read=true&sort=rating&order=desc&limit=5&page=1` (`200`, combined filters + `X-Total-Count`)

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 7
Content-Type: application/json; charset=utf-8
Content-Length: 1417
ETag: W/"589-1JJBmzGGDv9ud2CIgYHbAy/HkSA"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0c638c0a7462237e34a8f6"},"year":1965,"genre":"fantasy","read":true,"rating":5,"tags":["classic","sci-fi","desert"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a8fb"},{"title":"1984","author":{"name":"George Orwell","id":"6b0c638c0a7462237e34a8f7"},"year":1949,"genre":"fiction","read":true,"rating":5,"tags":["dystopia","classic","politics"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a8fe"},{"title":"The Hobbit","author":{"name":"J.R.R. Tolkien","id":"6b0c638c0a7462237e34a8fa"},"year":1937,"genre":"fantasy","read":true,"rating":5,"tags":["adventure","classic"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a905"},{"title":"Dune Messiah","author":{"name":"Frank Herbert","id":"6b0c638c0a7462237e34a8f6"},"year":1969,"genre":"fantasy","read":true,"rating":4,"tags":["sci-fi","sequel"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a8fc"},{"title":"Animal Farm","author":{"name":"George Orwell","id":"6b0c638c0a7462237e34a8f7"},"year":1945,"genre":"fiction","read":true,"rating":4,"tags":["satire","classic"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a8ff"}]
```

#### 3. `GET /api/books/6b0c638c0a7462237e34a8fb` (`200`, single book with populated author)

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 282
ETag: W/"11a-LSXPG87YZDDhYEr2HYF8KAKGyfw"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0c638c0a7462237e34a8f6"},"year":1965,"genre":"fantasy","read":true,"rating":5,"tags":["classic","sci-fi","desert"],"createdAt":"2026-11-29T17:40:28.715Z","updatedAt":"2026-11-29T17:40:28.715Z","id":"6b0c638c0a7462237e34a8fb"}
```

#### 4. `POST /api/books` (`201 Created` + `Location` header)

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0c64a461cf4b75100074b9
Content-Type: application/json; charset=utf-8
Content-Length: 284
ETag: W/"11c-pXAiIuM05JdpSQ2k4+TGOGXea5M"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Project Hail Mary","author":{"name":"Frank Herbert","id":"6b0c638c0a7462237e34a8f6"},"year":2021,"genre":"science","read":true,"rating":5,"tags":["sci-fi","space"],"createdAt":"2026-11-29T17:45:08.307Z","updatedAt":"2026-11-29T17:45:08.307Z","id":"6b0c64a461cf4b75100074b9"}
```

#### 5. `POST /api/books` (`400`, invalid body with validation `details`)

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 202
ETag: W/"ca-T0qlHkIbosHy9zrL0tC8978bhe8"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Title is required","Year must be at least 1000","Genre must be one of: fiction, non-fiction, science, history, fantasy, other","A book can have at most 5 tags"]}
```

#### 6. `POST /api/books` (`400`, rating sent for an unread book)

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 84
ETag: W/"54-eTIT74GSO6oQ0AoKi28nTAip9S8"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating is allowed only when read is true"]}
```

#### 7. `GET /api/books/not-a-valid-id` (`400`, malformed ObjectId)

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}
```

#### 8. `GET /api/books/000000000000000000000000` (`404`, well-formed non-existent ID)

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

#### 9. `POST /api/books` (`400`, non-existent author ID)

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 44
ETag: W/"2c-N91MBTBU4SWgKjOhc+ObZj6P4Rs"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Referenced author does not exist"}
```

#### 10. `POST /api/books` (`409`, duplicate book — case-insensitive title `"DUNE"` + same author)

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
```

#### 11. `DELETE /api/authors/6b0c638c0a7462237e34a8f6` (`409`, deleting an author who still has books)

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-D353Pe7P6Ls2vHxJ8x42via4/yc"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who still has books"}
```

#### 12. `GET /api/stats` (after adding the new book)

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 128
ETag: W/"80-8OAD/Lz8a1nutGY3cTHOEP/XalM"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":13,"read":8,"unread":5,"averageRating":4.5,"byGenre":{"non-fiction":2,"history":1,"fantasy":5,"fiction":2,"science":3}}
```

#### 13. `DELETE /api/books/6b0c64a461cf4b75100074b9` (`204 No Content`)

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

#### 14. `DELETE /api/books/6b0c64a461cf4b75100074b9` (`404`, repeated delete)

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 29 Nov 2026 17:45:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### `mongosh` Output

#### `db.books.findOne()`

```js
{
  _id: ObjectId('6b0c638c0a7462237e34a8fb'),
  title: 'Dune',
  author: ObjectId('6b0c638c0a7462237e34a8f6'),
  year: 1965,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'classic', 'sci-fi', 'desert' ],
  createdAt: ISODate('2026-11-29T17:40:28.715Z'),
  updatedAt: ISODate('2026-11-29T17:40:28.715Z'),
  __v: 0
}
```

**Explanation:** `author` is stored strictly as an `ObjectId` reference rather than an embedded object, while `tags` is an embedded string array inside the book document. MongoDB stores `_id` and `__v`, which the shared `toJSON` transform converts to `id` and omits from API JSON.

#### `db.authors.findOne()`

```js
{
  _id: ObjectId('6b0c638c0a7462237e34a8f6'),
  name: 'Frank Herbert',
  born: 1920,
  createdAt: ISODate('2026-11-29T17:40:28.705Z'),
  updatedAt: ISODate('2026-11-29T17:40:28.705Z'),
  __v: 0
}
```

**Explanation:** This author's `_id` matches the `author` `ObjectId` stored on the `Dune` book document above, with `createdAt` and `updatedAt` maintained automatically by Mongoose.

#### `db.books.getIndexes()`

```js
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
```

**Explanation:** Alongside `_id_`, the compound unique index `title_1_author_1` (`unique: true`) enforces one title per author, and its collation (`locale: 'en'`, `strength: 2`) makes the uniqueness check case-insensitive in MongoDB.

## Reasoning Questions

1. **Persistence.** Restarting the Express server kept all books and authors intact because the data lives in MongoDB rather than Node.js memory. Running `docker compose down` followed by `docker compose up -d` also preserved all data because `compose.yaml` mounts a named Docker volume (`mongo_data:/data/db`) declared under `volumes:`. Running `docker compose down -v` removed that named volume along with the container, leaving the database empty on the next start.
2. **`unique` and `409`.** Creating the same book twice produced a `MongoServerError` with code `11000` (`E11000 duplicate key error`). `unique: true` is an index directive rather than a Mongoose validator, so MongoDB enforces uniqueness atomically at write time instead of using a racy JavaScript pre-check. Our shared error-translation helper checks `err.code === 11000` and returns `409 Conflict`.
3. **Update validators.** Updating a book's `year` to a future year with `findByIdAndUpdate` and no options bypassed validation and saved the invalid year, whereas passing `{ runValidators: true }` rejected it with a `ValidationError`. Even with `runValidators: true`, update validators only inspect fields present in the update query and cannot reliably check cross-field rules (such as `read` vs. `rating` when only one field is patched). Using `findById` -> mutate -> `save()` validates the complete document as a whole.
4. **Not found vs invalid.** A malformed ID (`not-a-valid-id`) is not a valid 24-character hex `ObjectId`, whereas a well-formed ID (`000000000000000000000000`) has valid syntax but matches no document. For a malformed ID, Mongoose throws a `CastError` (or our ID check catches it) and the API responds with `400 Bad Request`; for a well-formed ID with no match, Mongoose returns `null` and the API responds with `404 Not Found`.
5. **Embedding vs referencing.** `tags` are short, bounded strings (at most 5) owned exclusively by one book, so embedding them avoids extra lookups. `author` is a shared entity with its own fields (`name`, `born`) referenced by many books, so referencing prevents duplication and stale author data. If tags later became standalone entities with their own metadata (descriptions, moderation status, or global renaming), referencing a separate `tags` collection would make more sense.
6. **Integrity and `populate`.** Temporarily removing our deletion guard and deleting an author who still has books succeeds in MongoDB (no foreign-key constraints), leaving a dangling `ObjectId`; fetching one of those books with `populate` then returns `author: null`. For a list of 10 books, `populate` sends **2 queries total**: one `find` on `books`, followed by one batched `find` on `authors` using `{ _id: { $in: [...] } }` with the unique author IDs. 7. **Secrets and configuration.** `server/.env` stores the active `MONGODB_URI`, while `server/.env.example` holds placeholder values and `server/server.js` provides only a local default fallback. Only `server/.env.example` and `server/server.js` are committed; `.env` is ignored via `.gitignore`. A classmate or hosted deployment (such as Atlas) simply sets `MONGODB_URI` in their own `.env` or environment without editing any code.  ## Self-Study Notes  - **Case-insensitive unique index:** Added a compound index `{ title: 1, author: 1 }` with `unique: true` and `collation: { locale: 'en', strength: 2 }`, initialized via `Model.init()` before `app.listen()`, and verified by submitting `"DUNE"` for the same author as `"Dune"` (`409`). - **Aggregation pipeline for `/api/stats`:** Used `$facet` and `$group` in MongoDB to compute `total`, `read`, `unread`, `averageRating`, and `byGenre` in a single database round trip instead of loading all documents into Node.js. - **`isValidObjectId` vs `isObjectIdOrHexString`:** `isValidObjectId()` returns `true` for any 12-character arbitrary string, whereas `isObjectIdOrHexString()` strictly accepts `ObjectId` instances or 24-character hex strings, preventing false positives on route/query IDs. - **Query debugging (`mongoose.set('debug', true)`):** Confirmed that `Book.find(...).populate('author', 'name')` executes exactly two queries (`books.find` + batched `authors.find` with `$in`).
- **Effect of `lean()`:** `.lean()` returns plain JS objects and skips schema `toJSON` transforms, which would leak `_id` and `__v`; therefore routes return hydrated Mongoose documents instead.
- **MongoDB logs:** Used `docker compose logs` to inspect MongoDB startup, connections, and index builds.

## Challenges Faced

- **CORS custom headers:** The React client could not read `X-Total-Count` for pagination until `exposedHeaders: ['X-Total-Count', 'Location']` was added to Express `cors`.
- **Cross-field `PATCH` validation:** Ensuring `read` and `rating` stay consistent on partial updates required using `findById` -> mutate -> `save()` rather than update queries.
- **Case-insensitive duplicates:** Enforcing `Dune` vs. `DUNE` uniqueness at the database level required adding a `strength: 2` collation to the compound index and calling `Model.init()` before serving requests.
- **Empty last page after deletion:** Deleting the final book on page 2 initially left an empty list until empty-page recovery was added in `App.jsx` to step back to the previous valid page.