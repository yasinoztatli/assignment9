import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

if (process.env.MONGOOSE_DEBUG === 'true') {
  mongoose.set('debug', true);
}

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ['X-Total-Count', 'Location'],
  })
);
app.use(express.json());

function isValidId(id) {
  return mongoose.isObjectIdOrHexString(id);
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
    if (keyPattern.title && keyPattern.author) {
      message = 'A book with this title and author already exists';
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

// --- Author and Book routes will be added in the next commits ---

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
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await Promise.all([Author.init(), Book.init()]);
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