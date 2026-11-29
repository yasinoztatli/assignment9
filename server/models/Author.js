import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

const CURRENT_YEAR = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      minLength: [1, 'Author name must be at least 1 character'],
      maxLength: [100, 'Author name must be at most 100 characters'],
    },
    born: {
      type: Number,
      min: [1000, 'Birth year must be at least 1000'],
      max: [CURRENT_YEAR, `Birth year cannot be greater than ${CURRENT_YEAR}`],
      validate: {
        validator(value) {
          return value === null || value === undefined || Number.isInteger(value);
        },
        message: 'Birth year must be an integer',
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

authorSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

const Author = mongoose.model('Author', authorSchema);

export default Author;