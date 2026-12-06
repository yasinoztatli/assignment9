import mongoose from 'mongoose';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function validateId(req, res, next) {
  const { id } = req.params;

  if (
    typeof id !== 'string' ||
    !OBJECT_ID_REGEX.test(id) ||
    !mongoose.isValidObjectId(id)
  ) {
    return res.status(400).json({ error: 'Invalid ID format' });
  }

  next();
}