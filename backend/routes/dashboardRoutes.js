import { Router } from 'express';
import { getHrDashboard, getEmployeeDashboard } from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/hr', authorize('hr'), getHrDashboard);
router.get('/employee', authorize('employee'), getEmployeeDashboard);

export default router;
