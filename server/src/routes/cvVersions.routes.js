import { Router } from 'express';
import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  cvSchema,
  listCVVersions,
  createCVVersion,
  updateCVVersion,
  deleteCVVersion,
  setDefaultCVVersion,
} from '../controllers/cvVersions.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listCVVersions);
router.post('/', validate(cvSchema), createCVVersion);
router.put('/:id', validate(cvSchema), updateCVVersion);
router.delete('/:id', deleteCVVersion);
router.patch('/:id/default', setDefaultCVVersion);

export default router;
