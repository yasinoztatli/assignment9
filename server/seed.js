import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { User } from './models/User.js';

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@example.com')
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const BCRYPT_COST = 12;

if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
  console.error(
    'SEED_PASSWORD environment variable must be set and at least 8 characters long.'
  );
  process.exit(1);
}

if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error(
    'ADMIN_PASSWORD environment variable must be set and at least 8 characters long.'
  );
  process.exit(1);
}

const SEED_AUTHORS = [
  { name: 'Frank Herbert', born: 1920 },
  { name: 'George Orwell', born: 1903 },
  { name: 'Yuval Noah Harari', born: 1976 },
  { name: 'Stephen Hawking', born: 1942 },
  { name: 'J.R.R. Tolkien', born: 1892 },
];

async function seed() {
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  await Promise.all([
    Author.syncIndexes(),
    Book.syncIndexes(),
    User.syncIndexes(),
  ]);

  const [userPasswordHash, adminPasswordHash] = await Promise.all([
    bcrypt.hash(SEED_PASSWORD, BCRYPT_COST),
    bcrypt.hash(ADMIN_PASSWORD, BCRYPT_COST),
  ]);

  const [alice, bob, admin] = await User.create([
    {
      email: 'alice@example.com',
      passwordHash: userPasswordHash,
      role: 'user',
    },
    {
      email: 'bob@example.com',
      passwordHash: userPasswordHash,
      role: 'user',
    },
    {
      email: ADMIN_EMAIL,
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
  ]);

  const createdAuthors = await Author.create(SEED_AUTHORS);
  const authorByName = new Map(
    createdAuthors.map((author) => [author.name, author._id])
  );

  const seedBooks = [
    // Alice's reading list (6 books)
    {
      title: 'Dune',
      author: authorByName.get('Frank Herbert'),
      owner: alice._id,
      year: 1965,
      genre: 'fantasy',
      read: true,
      rating: 5,
      tags: ['classic', 'sci-fi', 'desert'],
    },
    {
      title: 'Dune Messiah',
      author: authorByName.get('Frank Herbert'),
      owner: alice._id,
      year: 1969,
      genre: 'fantasy',
      read: true,
      rating: 4,
      tags: ['sci-fi', 'sequel'],
    },
    {
      title: '1984',
      author: authorByName.get('George Orwell'),
      owner: alice._id,
      year: 1949,
      genre: 'fiction',
      read: true,
      rating: 5,
      tags: ['dystopia', 'classic', 'politics'],
    },
    {
      title: 'Animal Farm',
      author: authorByName.get('George Orwell'),
      owner: alice._id,
      year: 1945,
      genre: 'fiction',
      read: true,
      rating: 4,
      tags: ['satire', 'classic'],
    },
    {
      title: 'Sapiens: A Brief History of Humankind',
      author: authorByName.get('Yuval Noah Harari'),
      owner: alice._id,
      year: 2011,
      genre: 'history',
      read: true,
      rating: 4,
      tags: ['history', 'anthropology'],
    },
    {
      title: 'The Hobbit',
      author: authorByName.get('J.R.R. Tolkien'),
      owner: alice._id,
      year: 1937,
      genre: 'fantasy',
      read: false,
      rating: null,
      tags: ['adventure', 'classic'],
    },

    // Bob's reading list (6 books — includes Dune to verify per-owner uniqueness)
    {
      title: 'Dune',
      author: authorByName.get('Frank Herbert'),
      owner: bob._id,
      year: 1965,
      genre: 'fantasy',
      read: false,
      rating: null,
      tags: ['sci-fi'],
    },
    {
      title: 'Children of Dune',
      author: authorByName.get('Frank Herbert'),
      owner: bob._id,
      year: 1976,
      genre: 'fantasy',
      read: false,
      rating: null,
      tags: ['sci-fi'],
    },
    {
      title: 'Homage to Catalonia',
      author: authorByName.get('George Orwell'),
      owner: bob._id,
      year: 1938,
      genre: 'non-fiction',
      read: true,
      rating: 4,
      tags: ['memoir'],
    },
    {
      title: 'Homo Deus',
      author: authorByName.get('Yuval Noah Harari'),
      owner: bob._id,
      year: 2015,
      genre: 'non-fiction',
      read: false,
      rating: null,
      tags: ['future', 'technology'],
    },
    {
      title: 'A Brief History of Time',
      author: authorByName.get('Stephen Hawking'),
      owner: bob._id,
      year: 1988,
      genre: 'science',
      read: false,
      rating: null,
      tags: ['physics', 'cosmology'],
    },
    {
      title: 'The Universe in a Nutshell',
      author: authorByName.get('Stephen Hawking'),
      owner: bob._id,
      year: 2001,
      genre: 'science',
      read: true,
      rating: 5,
      tags: ['physics'],
    },
  ];

  const createdBooks = await Book.create(seedBooks);

  console.log(
    `Seeded 3 users (${alice.email}, ${bob.email}, ${admin.email} [admin]), ${createdAuthors.length} authors, and ${createdBooks.length} books.`
  );
}

try {
  await seed();
} catch (err) {
  console.error('Failed to seed database:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}