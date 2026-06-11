import { Router } from 'express';

import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  applicationSchema,
  statusSchema,
  listApplications,
  createApplication,
  getApplication,
  updateApplication,
  deleteApplication,
  updateApplicationStatus,
} from '../controllers/applications.controller.js';

const router = Router();

// All application routes require authentication and are scoped to the user.
router.use(requireAuth);

router.get('/', listApplications);
router.post('/', validate(applicationSchema), createApplication);

router.get('/:id', getApplication);
router.put('/:id', validate(applicationSchema), updateApplication);
router.delete('/:id', deleteApplication);

router.patch('/:id/status', validate(statusSchema), updateApplicationStatus);

export default router;
