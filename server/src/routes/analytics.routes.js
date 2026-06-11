import { Router } from 'express';
import requireAuth from '../middleware/authMiddleware.js';
import {
  getDashboard,
  getCharts,
  getInsights,
} from '../controllers/analytics.controller.js';

const router = Router();

// All analytics routes require authentication and are scoped to req.user.id.
router.use(requireAuth);

router.get('/dashboard', getDashboard);
router.get('/charts', getCharts);
router.get('/insights', getInsights);

export default router;
