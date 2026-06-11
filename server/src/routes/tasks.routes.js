import { Router } from 'express';

import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  taskSchema,
  listTasks,
  createTask,
  updateTask,
  deleteTask,
  completeTask,
} from '../controllers/tasks.controller.js';

const router = Router();

// All task routes require authentication.
router.use(requireAuth);

router.get('/', listTasks);
router.post('/', validate(taskSchema), createTask);
router.put('/:id', validate(taskSchema), updateTask);
router.delete('/:id', deleteTask);
router.patch('/:id/complete', completeTask);

export default router;
