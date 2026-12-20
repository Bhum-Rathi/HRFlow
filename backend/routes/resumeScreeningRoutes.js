import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createResumeScreening,
  getResumeScreenings,
  getResumeScreeningById,
  downloadScreeningResume,
  deleteResumeScreening,
} from '../controllers/resumeScreeningController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadResumePdf } from '../middleware/uploadMiddleware.js';

const router = Router();

// Strictly HR-only module
router.use(protect, authorize('hr'));

const aiScreeningLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI screening requests. Please wait a few minutes and try again.',
  },
});

router
  .route('/')
  .get(getResumeScreenings)
  .post(aiScreeningLimiter, uploadResumePdf.single('resume'), createResumeScreening);

router.get('/:id/file', downloadScreeningResume);
router.route('/:id').get(getResumeScreeningById).delete(deleteResumeScreening);

export default router;
