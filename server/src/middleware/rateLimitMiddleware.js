import rateLimit from 'express-rate-limit';

const tooManyRequests = (req, res) => {
  res.status(429).json({
    message: 'Too many requests, please try again later.',
    errors: [],
  });
};

// Login: max 5 attempts per 15 minutes.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyRequests,
});

// Register: max 5 attempts per hour.
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyRequests,
});

// General API: max 200 requests per 15 minutes.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyRequests,
});
