import jwt from 'jsonwebtoken';
import env from '../config/env.js';

// Sign a JWT for the given user id.
export const signToken = (userId) =>
  jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

// Return a shallow copy of a user object without the passwordHash field.
export const sanitizeUser = (user) => {
  if (!user) return user;
  // eslint-disable-next-line no-unused-vars
  const { passwordHash, ...safe } = user;
  return safe;
};

// Convert a value to a Date, or null for empty/invalid input.
export const toDate = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Convert a value to an integer, or null when not a valid number.
export const toInt = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
};

// Build a pagination metadata object for list responses.
export const buildPagination = (page, limit, total) => {
  const safeLimit = limit > 0 ? limit : 1;
  return {
    page,
    limit,
    total,
    totalPages: total > 0 ? Math.ceil(total / safeLimit) : 0,
  };
};
