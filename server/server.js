import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Author from './models/Author.js';
import Book, { GENRES } from './models/Book.js';
import { User } from './models/User.js';
import { requestLogger } from './middleware/requestLogger.js';
import { validateId } from './middleware/validateId.js';
import { requireAuth, requireRole } from './middleware/auth.js';

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    'Startup error: JWT_SECRET must be set and at least 32 characters long.'
  );
  process.exit(1);
}

const BCRYPT_COST = 12;
const MAX_PASSWORD_BYTES = 72;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const ALLOWED_SORT_FIELDS = ['title', 'year', 'rating', 'createdAt'];
const ALLOWED_ORDERS = ['asc', 'desc'];

let dummyPasswordHash = '';

if (process.env.MONGOOSE_DEBUG === 'true') {
  mongoose.set('debug', true);
}

const app = express();

app.use(requestLogger);
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ['X-Total-Count', 'Location'],
  })
);
app.use(express.json());

function isValidId(id) {
  return (
    typeof id === 'string' &&
    OBJECT_ID_REGEX.test(id) &&
    mongoose.isValidObjectId(id)
  );
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePositiveInt(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }
  const num = Number(value);
  return Number.isSafeInteger(num) && num >= 1 ? num : null;
}

async function validateAuthorReference(authorId) {
  if (authorId === undefined || authorId === null || authorId === '') {
    return null;
  }
  if (!isValidId(authorId)) {
    return 'Author must be a valid author id';
  }
  const exists = await Author.exists({ _id: authorId });
  if (!exists) {
    return 'Referenced author does not exist';
  }
  return null;
}

function translateDbError(err) {
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors).map((fieldErr) =>
      fieldErr.name === 'CastError'
        ? `Invalid value for ${fieldErr.path}`
        : fieldErr.message
    );
    return {
      status: 400,
      body: {
        error: 'Validation failed',
        details,
      },
    };
  }

  if (err?.name === 'CastError') {
    return {
      status: 400,
      body: {
        error: `Invalid ${err.path || 'id'} format`,
      },
    };
  }

  const errorCode = err?.code ?? err?.cause?.code;
  if (errorCode === 11000) {
    const keyPattern = err?.keyPattern || err?.cause?.keyPattern || {};
    let message = 'Duplicate value violates a unique constraint';
    if (keyPattern.email) {
      message = 'An account with this email already exists';
    } else if (keyPattern.title && keyPattern.author) {
      message = 'You already have a book with this title and author';
    } else if (keyPattern.name) {
      message = 'An author with this name already exists';
    }
    return {
      status: 409,
      body: { error: message },
    };
  }

  return null;
}

// --- Public Authentication Routes ---

app.post('/api/auth/register', async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password must be strings' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address' });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: 'Password must be at least 8 characters long' });
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return res
      .status(400)
      .json({ error: 'Password must be at most 72 bytes long' });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
  });

  return res.status(201).json(user);
});

app.post('/api/auth/login', async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim() === '' ||
    password.length === 0
  ) {
    return res
      .status(400)
      .json({ error: 'Email and password are required strings' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash'
  );

  const hashToCompare = user ? user.passwordHash : dummyPasswordHash;
  const passwordMatches = await bcrypt.compare(password, hashToCompare);

  if (!user || !passwordMatches) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
  );

  return res.json({ token, user });
});

// --- Authenticated Current User ---

app.get('/api/me', requireAuth, (req, res) => {
  return res.json(req.user);
});

// --- Authors API (reads: authenticated, mutations: admin only) ---

app.get('/api/authors', requireAuth, async (_req, res) => {
  const authors = await Author.find()
    .collation({ locale: 'en', strength: 2 })
    .sort({ name: 1 });
  res.json(authors);
});

app.get('/api/authors/:id', requireAuth, validateId, async (req, res) => {
  const author = await Author.findById(req.params.id);
  if (!author) {
    return res.status(404).json({ error: 'Author not found' });
  }

  return res.json(author);
});

app.post(
  '/api/authors',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: 'Request body must be a JSON object' });
    }

    const authorData = {
      name: req.body.name,
    };

    if (
      Object.hasOwn(req.body, 'born') &&
      req.body.born !== null &&
      req.body.born !== ''
    ) {
      authorData.born = req.body.born;
    }

    const author = await Author.create(authorData);
    return res.status(201).location(`/api/authors/${author.id}`).json(author);
  }
);

app.patch(
  '/api/authors/:id',
  requireAuth,
  requireRole('admin'),
  validateId,
  async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: 'Request body must be a JSON object' });
    }

    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    if (Object.hasOwn(req.body, 'name')) {
      author.name = req.body.name;
    }
    if (Object.hasOwn(req.body, 'born')) {
      author.born =
        req.body.born === null || req.body.born === ''
          ? undefined
          : req.body.born;
    }

    await author.save();
    return res.json(author);
  }
);

app.delete(
  '/api/authors/:id',
  requireAuth,
  requireRole('admin'),
  validateId,
  async (req, res) => {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    const hasBooks = await Book.exists({ author: author._id });
    if (hasBooks) {
      return res
        .status(409)
        .json({ error: 'Cannot delete an author who still has books' });
    }

    await author.deleteOne();
    return res.status(204).end();
  }
);

// --- Books API (authenticated & owner-scoped) ---

app.get('/api/books', requireAuth, async (req, res) => {
  for (const [key, value] of Object.entries(req.query)) {
    if (Array.isArray(value)) {
      return res
        .status(400)
        .json({ error: `Query parameter "${key}" must not be repeated` });
    }
  }

  const filter = { owner: req.user._id };

  if (req.query.genre !== undefined) {
    if (!GENRES.includes(req.query.genre)) {
      return res
        .status(400)
        .json({ error: `Invalid genre. Must be one of: ${GENRES.join(', ')}` });
    }
    filter.genre = req.query.genre;
  }

  if (req.query.read !== undefined) {
    if (req.query.read !== 'true' && req.query.read !== 'false') {
      return res
        .status(400)
        .json({ error: 'Invalid read parameter. Must be "true" or "false"' });
    }
    filter.read = req.query.read === 'true';
  }

  if (req.query.author !== undefined) {
    if (!isValidId(req.query.author)) {
      return res
        .status(400)
        .json({ error: 'Invalid author query parameter' });
    }
    filter.author = req.query.author;
  }

  if (req.query.tag !== undefined) {
    const normalizedTag = req.query.tag.trim().toLowerCase();
    if (!normalizedTag) {
      return res
        .status(400)
        .json({ error: 'Invalid tag query parameter' });
    }
    filter.tags = normalizedTag;
  }

  if (req.query.q !== undefined) {
    const trimmedQuery = req.query.q.trim();
    if (!trimmedQuery) {
      return res
        .status(400)
        .json({ error: 'Invalid q query parameter' });
    }
    filter.title = {
      $regex: escapeRegex(trimmedQuery),
      $options: 'i',
    };
  }

  const sortField = req.query.sort ?? 'createdAt';
  if (!ALLOWED_SORT_FIELDS.includes(sortField)) {
    return res.status(400).json({
      error: `Invalid sort field. Must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`,
    });
  }

  const order = req.query.order ?? 'asc';
  if (!ALLOWED_ORDERS.includes(order)) {
    return res
      .status(400)
      .json({ error: 'Invalid order parameter. Must be "asc" or "desc"' });
  }

  let limit = 10;
  if (req.query.limit !== undefined) {
    const parsedLimit = parsePositiveInt(req.query.limit);
    if (parsedLimit === null || parsedLimit > 50) {
      return res.status(400).json({
        error: 'Invalid limit parameter. Must be an integer between 1 and 50',
      });
    }
    limit = parsedLimit;
  }

  let page = 1;
  if (req.query.page !== undefined) {
    const parsedPage = parsePositiveInt(req.query.page);
    if (parsedPage === null) {
      return res
        .status(400)
        .json({ error: 'Invalid page parameter. Must be an integer >= 1' });
    }
    page = parsedPage;
  }

  const sortDirection = order === 'desc' ? -1 : 1;
  const skip = (page - 1) * limit;

  let booksQuery = Book.find(filter)
    .sort({ [sortField]: sortDirection, _id: 1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'name');

  if (sortField === 'title') {
    booksQuery = booksQuery.collation({ locale: 'en', strength: 2 });
  }

  const [books, totalCount] = await Promise.all([
    booksQuery,
    Book.countDocuments(filter),
  ]);

  res.set('X-Total-Count', String(totalCount));
  return res.json(books);
});

app.get('/api/books/:id', requireAuth, validateId, async (req, res) => {
  const book = await Book.findById(req.params.id).populate('author', 'name');
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }

  if (!book.owner.equals(req.user._id)) {
    return res
      .status(403)
      .json({ error: 'Forbidden: you do not have access to this book' });
  }

  return res.json(book);
});

app.post('/api/books', requireAuth, async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const authorError = await validateAuthorReference(req.body.author);
  if (authorError) {
    return res.status(400).json({ error: authorError });
  }

  const {
    id: _ignoredId,
    _id: _ignoredMongoId,
    owner: _ignoredOwner,
    createdAt: _ignoredCreatedAt,
    updatedAt: _ignoredUpdatedAt,
    ...payload
  } = req.body;

  const book = await Book.create({
    ...payload,
    owner: req.user._id,
  });
  await book.populate('author', 'name');

  return res.status(201).location(`/api/books/${book.id}`).json(book);
});

app.put('/api/books/:id', requireAuth, validateId, async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const book = await Book.findById(req.params.id);
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }

  if (!book.owner.equals(req.user._id)) {
    return res
      .status(403)
      .json({ error: 'Forbidden: you do not have access to this book' });
  }

  const authorError = await validateAuthorReference(req.body.author);
  if (authorError) {
    return res.status(400).json({ error: authorError });
  }

  book.title = req.body.title;
  book.author = req.body.author;
  book.year = req.body.year;
  book.genre =
    Object.hasOwn(req.body, 'genre') && req.body.genre !== undefined
      ? req.body.genre
      : 'other';
  book.read =
    Object.hasOwn(req.body, 'read') && req.body.read !== undefined
      ? req.body.read
      : false;
  book.rating =
    Object.hasOwn(req.body, 'rating') && req.body.rating !== undefined
      ? req.body.rating
      : null;
  book.tags =
    Object.hasOwn(req.body, 'tags') && req.body.tags !== undefined
      ? req.body.tags
      : [];

  await book.save();
  await book.populate('author', 'name');

  return res.json(book);
});

app.patch('/api/books/:id', requireAuth, validateId, async (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const book = await Book.findById(req.params.id);
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }

  if (!book.owner.equals(req.user._id)) {
    return res
      .status(403)
      .json({ error: 'Forbidden: you do not have access to this book' });
  }

  if (Object.hasOwn(req.body, 'author')) {
    const authorError = await validateAuthorReference(req.body.author);
    if (authorError) {
      return res.status(400).json({ error: authorError });
    }
    book.author = req.body.author;
  }

  const updatableFields = ['title', 'year', 'genre', 'read', 'rating', 'tags'];
  for (const field of updatableFields) {
    if (Object.hasOwn(req.body, field)) {
      book[field] = req.body[field];
    }
  }

  await book.save();
  await book.populate('author', 'name');

  return res.json(book);
});

app.delete('/api/books/:id', requireAuth, validateId, async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }

  if (!book.owner.equals(req.user._id)) {
    return res
      .status(403)
      .json({ error: 'Forbidden: you do not have access to this book' });
  }

  await book.deleteOne();
  return res.status(204).end();
});

// --- Statistics API (authenticated & owner-scoped) ---

app.get('/api/stats', requireAuth, async (req, res) => {
  const [result] = await Book.aggregate([
    {
      $match: { owner: req.user._id },
    },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              read: { $sum: { $cond: ['$read', 1, 0] } },
              unread: { $sum: { $cond: ['$read', 0, 1] } },
              averageRating: { $avg: '$rating' },
            },
          },
        ],
        byGenre: [
          {
            $group: {
              _id: '$genre',
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  const summary = result?.summary?.[0];
  const byGenre = {};

  for (const entry of result?.byGenre ?? []) {
    if (entry._id && entry.count > 0) {
      byGenre[entry._id] = entry.count;
    }
  }

  const averageRating =
    summary?.averageRating === null || summary?.averageRating === undefined
      ? null
      : Number(summary.averageRating.toFixed(2));

  return res.json({
    total: summary?.total ?? 0,
    read: summary?.read ?? 0,
    unread: summary?.unread ?? 0,
    averageRating,
    byGenre,
  });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }

  const translated = translateDbError(err);
  if (translated) {
    return res.status(translated.status).json(translated.body);
  }

  console.error(err);
  return res.status(500).json({ error: 'Something went wrong' });
});

async function start() {
  try {
    dummyPasswordHash = await bcrypt.hash(
      'dummy-password-for-timing-mitigation',
      BCRYPT_COST
    );
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await Promise.all([Author.init(), Book.init(), User.init()]);
    console.log('Connected to MongoDB and initialized indexes');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();