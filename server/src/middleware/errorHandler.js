import { ZodError } from 'zod';
import {
  PrismaClientKnownRequestError,
} from '@prisma/client/runtime/library';

// 404 handler for unmatched routes.
export const notFound = (req, res, _next) => {
  res.status(404).json({ message: 'Route not found', errors: [] });
};

// Central error handler — always responds in the locked error format.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Zod validation errors -> 400 with mapped field issues.
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return res
      .status(400)
      .json({ message: 'Validation failed', errors });
  }

  // Prisma known request errors.
  if (
    err instanceof PrismaClientKnownRequestError ||
    err?.code === 'P2002' ||
    err?.code === 'P2025'
  ) {
    if (err.code === 'P2002') {
      return res.status(409).json({ message: 'Already exists', errors: [] });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Not found', errors: [] });
    }
  }

  // JWT errors -> 401.
  if (
    err?.name === 'JsonWebTokenError' ||
    err?.name === 'TokenExpiredError'
  ) {
    return res
      .status(401)
      .json({ message: 'Invalid or expired token', errors: [] });
  }

  const status = err?.status || 500;
  const message =
    status === 500
      ? err?.message || 'Internal server error'
      : err?.message || 'Request failed';

  if (status === 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  return res.status(status).json({ message, errors: [] });
};

export default errorHandler;
