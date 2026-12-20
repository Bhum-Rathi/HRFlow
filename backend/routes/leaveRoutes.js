import { Router } from 'express';
import {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
} from '../controllers/leaveController.js';
import { protect, authorize, requireEmployeeProfile } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

// Employee self-service routes
router.post('/', authorize('employee'), requireEmployeeProfile, applyLeave);
router.get('/me', authorize('employee'), requireEmployeeProfile, getMyLeaves);

// HR management routes
router.get('/', authorize('hr'), getAllLeaves);
router.patch('/:id/review', authorize('hr'), reviewLeave);

export default router;
