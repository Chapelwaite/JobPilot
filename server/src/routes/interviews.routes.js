import { Router } from 'express';

import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  listInterviews,
  createInterview,
  updateInterview,
  deleteInterview,
  updateInterviewResult,
  interviewSchema,
  interviewResultSchema,
} from '../controllers/interviews.controller.js';

const router = Router();

// All interview routes require an authenticated user.
router.use(requireAuth);

router.get('/', listInterviews);
router.post('/', validate(interviewSchema), createInterview);
router.put('/:id', validate(interviewSchema), updateInterview);
router.delete('/:id', deleteInterview);
router.patch('/:id/result', validate(interviewResultSchema), updateInterviewResult);

export default router;
