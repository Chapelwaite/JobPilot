import { Router } from 'express';
import { z } from 'zod';

import { validate } from '../middleware/validateRequest.js';
import requireAuth from '../middleware/authMiddleware.js';
import {
  updateProfile,
  updatePassword,
} from '../controllers/user.controller.js';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Invalid email'),
  targetRole: z.string().trim().nullish(),
  targetLocation: z.string().trim().nullish(),
  preferredRemoteType: z
    .enum(['ONSITE', 'HYBRID', 'REMOTE'])
    .nullish(),
  defaultCurrency: z.string().trim().min(1).max(8),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const router = Router();

router.put('/profile', requireAuth, validate(profileSchema), updateProfile);

router.put('/password', requireAuth, validate(passwordSchema), updatePassword);

export default router;
