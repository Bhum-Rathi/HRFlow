import { Router } from 'express';
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getDepartments);

// Only HR can mutate departments
router.post('/', authorize('hr'), createDepartment);
router.put('/:id', authorize('hr'), updateDepartment);
router.delete('/:id', authorize('hr'), deleteDepartment);

export default router;
