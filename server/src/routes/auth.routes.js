import { Router } from 'express';
import { z } from 'zod';

import { validate } from '../middleware/validateRequest.js';
import requireAuth from '../middleware/authMiddleware.js';
import {
  loginLimiter,
  registerLimiter,
} from '../middleware/rateLimitMiddleware.js';
import { register, login, me } from '../controllers/auth.controller.js';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

const router = Router();

router.post(
  '/register',
  registerLimiter,
  validate(registerSchema),
  register,
);

router.post('/login', loginLimiter, validate(loginSchema), login);

router.get('/me', requireAuth, me);

export default router;
