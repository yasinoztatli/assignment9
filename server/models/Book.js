import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const GENRES = [
  'fiction',
  'non-fiction',
  'science',
  'history',
  'fantasy',
  'other',
];

const CURRENT_YEAR = new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minLength: [1, 'Title must be at least 1 character'],
      maxLength: [100, 'Title must be at most 100 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'Author is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1000, 'Year must be at least 1000'],
      max: [CURRENT_YEAR, `Year cannot be greater than ${CURRENT_YEAR}`],
      validate: {
        validator(value) {
          return value === null || value === undefined || Number.isInteger(value);
        },
        message: 'Year must be an integer',
      },
    },
    genre: {
      type: String,
      enum: {
        values: GENRES,
        message: `Genre must be one of: ${GENRES.join(', ')}`,
      },
      default: 'other',
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: [
        {
          validator(value) {
            return (
              value === null || value === undefined || Number.isInteger(value)
            );
          },
          message: 'Rating must be an integer',
        },
        {
          validator(value) {
            if (value === null || value === undefined) return true;
            return this.read === true;
          },
          message: 'Rating is allowed only when read is true',
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minLength: [1, 'Each tag must be at least 1 character'],
          maxLength: [20, 'Each tag must be at most 20 characters'],
        },
      ],
      default: [],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length <= 5;
        },
        message: 'A book can have at most 5 tags',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: {
      transform: toJSONTransform,
    },
  }
);

bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

const Book = mongoose.model('Book', bookSchema);

export default Book;