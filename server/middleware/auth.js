import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

function sendUnauthorized(res) {
  res.set('WWW-Authenticate', 'Bearer');
  return res.status(401).json({ error: 'Invalid or missing authentication token' });
}

export async function requireAuth(req, res, next) {
  const authHeader = req.get('Authorization');

  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return sendUnauthorized(res);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendUnauthorized(res);
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch (err) {
    if (
      err.name === 'TokenExpiredError' ||
      err.name === 'JsonWebTokenError' ||
      err.name === 'NotBeforeError'
    ) {
      return sendUnauthorized(res);
    }
    return next(err);
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !mongoose.isValidObjectId(payload.sub)
  ) {
    return sendUnauthorized(res);
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return sendUnauthorized(res);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user) {
      return sendUnauthorized(res);
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }

    return next();
  };
}