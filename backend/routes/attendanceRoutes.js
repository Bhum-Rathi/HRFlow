import { Router } from 'express';
import {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
} from '../controllers/attendanceController.js';
import { protect, authorize, requireEmployeeProfile } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

// Employee self-service routes
router.post('/check-in', authorize('employee'), requireEmployeeProfile, checkIn);
router.post('/check-out', authorize('employee'), requireEmployeeProfile, checkOut);
router.get('/me', authorize('employee'), requireEmployeeProfile, getMyAttendance);

// HR oversight route
router.get('/', authorize('hr'), getAllAttendance);

export default router;
