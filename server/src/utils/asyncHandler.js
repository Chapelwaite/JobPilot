// Wraps an async route handler so rejected promises are forwarded to Express's
// error handling middleware via next().
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
