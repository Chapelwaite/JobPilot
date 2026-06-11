import prisma from '../config/prisma.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { signToken, sanitizeUser } from '../utils/normalize.js';

// Build an Error carrying an HTTP status for the central error handler.
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Register a new user. Throws 409 when the email is already taken.
export const registerUser = async ({ fullName, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw httpError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { fullName, email, passwordHash },
  });

  return { token: signToken(user.id), user: sanitizeUser(user) };
};

// Authenticate a user. Throws 401 on unknown email or wrong password.
export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw httpError(401, 'Invalid email or password');
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw httpError(401, 'Invalid email or password');
  }

  return { token: signToken(user.id), user: sanitizeUser(user) };
};
