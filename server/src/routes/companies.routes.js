import { Router } from 'express';
import requireAuth from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import {
  companySchema,
  listCompanies,
  createCompany,
  getCompany,
  updateCompany,
  deleteCompany,
} from '../controllers/companies.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listCompanies);
router.post('/', validate(companySchema), createCompany);
router.get('/:id', getCompany);
router.put('/:id', validate(companySchema), updateCompany);
router.delete('/:id', deleteCompany);

export default router;
