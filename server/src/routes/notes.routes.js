import { Router } from 'express';

import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  noteSchema,
  listNotes,
  createNote,
  updateNote,
  deleteNote,
} from '../controllers/notes.controller.js';

const router = Router();

// All note routes require authentication.
router.use(requireAuth);

router.get('/', listNotes);
router.post('/', validate(noteSchema), createNote);
router.put('/:id', validate(noteSchema), updateNote);
router.delete('/:id', deleteNote);

export default router;
