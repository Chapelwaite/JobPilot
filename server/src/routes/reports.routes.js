import { Router } from 'express';
import requireAuth from '../middleware/authMiddleware.js';
import {
  exportApplications,
  exportInterviews,
  exportTasks,
} from '../controllers/reports.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/applications.csv', exportApplications);
router.get('/interviews.csv', exportInterviews);
router.get('/tasks.csv', exportTasks);

export default router;
