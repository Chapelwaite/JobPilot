import { Router } from 'express';
import { z } from 'zod';

import { validate } from '../middleware/validateRequest.js';
import requireAuth from '../middleware/authMiddleware.js';
import {
  listContacts,
  createContact,
  updateContact,
  deleteContact,
} from '../controllers/contacts.controller.js';

// Accept an empty string OR a valid email; empty becomes optional.
const emailOrEmpty = z
  .string()
  .trim()
  .email('Invalid email')
  .or(z.literal(''))
  .optional();

// Accept an empty string OR a valid URL.
const urlOrEmpty = z
  .string()
  .trim()
  .url('Invalid URL')
  .or(z.literal(''))
  .optional();

const contactSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required'),
  email: emailOrEmpty,
  phone: z.string().trim().optional(),
  role: z.string().trim().optional(),
  linkedinUrl: urlOrEmpty,
  notes: z.string().trim().optional(),
  companyId: z.string().trim().min(1).optional(),
  applicationId: z.string().trim().min(1).optional(),
});

const router = Router();

router.use(requireAuth);

router.get('/', listContacts);
router.post('/', validate(contactSchema), createContact);
router.put('/:id', validate(contactSchema), updateContact);
router.delete('/:id', deleteContact);

export default router;
