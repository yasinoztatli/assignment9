import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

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

  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

  const createdAuthors = await Author.create(SEED_AUTHORS);
  const authorByName = new Map(
    createdAuthors.map((author) => [author.name, author._id])
  );

  const seedBooks = [
    {
      title: 'Dune',
      author: authorByName.get('Frank Herbert'),
      year: 1965,
      genre: 'fantasy',
      read: true,
      rating: 5,
      tags: ['classic', 'sci-fi', 'desert'],
    },
    {
      title: 'Dune Messiah',
      author: authorByName.get('Frank Herbert'),
      year: 1969,
      genre: 'fantasy',
      read: true,
      rating: 4,
      tags: ['sci-fi', 'sequel'],
    },
    {
      title: 'Children of Dune',
      author: authorByName.get('Frank Herbert'),
      year: 1976,
      genre: 'fantasy',
      read: false,
      rating: null,
      tags: ['sci-fi'],
    },
    {
      title: '1984',
      author: authorByName.get('George Orwell'),
      year: 1949,
      genre: 'fiction',
      read: true,
      rating: 5,
      tags: ['dystopia', 'classic', 'politics'],
    },
    {
      title: 'Animal Farm',
      author: authorByName.get('George Orwell'),
      year: 1945,
      genre: 'fiction',
      read: true,
      rating: 4,
      tags: ['satire', 'classic'],
    },
    {
      title: 'Homage to Catalonia',
      author: authorByName.get('George Orwell'),
      year: 1938,
      genre: 'non-fiction',
      read: false,
      rating: null,
      tags: ['memoir'],
    },
    {
      title: 'Sapiens: A Brief History of Humankind',
      author: authorByName.get('Yuval Noah Harari'),
      year: 2011,
      genre: 'history',
      read: true,
      rating: 4,
      tags: ['history', 'anthropology'],
    },
    {
      title: 'Homo Deus',
      author: authorByName.get('Yuval Noah Harari'),
      year: 2015,
      genre: 'non-fiction',
      read: false,
      rating: null,
      tags: ['future', 'technology'],
    },
    {
      title: 'A Brief History of Time',
      author: authorByName.get('Stephen Hawking'),
      year: 1988,
      genre: 'science',
      read: false,
      rating: null,
      tags: ['physics', 'cosmology'],
    },
    {
      title: 'The Universe in a Nutshell',
      author: authorByName.get('Stephen Hawking'),
      year: 2001,
      genre: 'science',
      read: true,
      rating: 4,
      tags: ['physics'],
    },
    {
      title: 'The Hobbit',
      author: authorByName.get('J.R.R. Tolkien'),
      year: 1937,
      genre: 'fantasy',
      read: true,
      rating: 5,
      tags: ['adventure', 'classic'],
    },
    {
      title: 'The Silmarillion',
      author: authorByName.get('J.R.R. Tolkien'),
      year: 1977,
      genre: 'fantasy',
      read: false,
      rating: null,
      tags: [],
    },
  ];

  const createdBooks = await Book.create(seedBooks);

  console.log(
    `Seeded ${createdAuthors.length} authors and ${createdBooks.length} books.`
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