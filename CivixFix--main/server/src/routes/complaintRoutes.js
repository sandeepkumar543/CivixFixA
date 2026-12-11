import {
  createComplaint,
  getComplaints,
  getMyComplaints,
  getAssignedComplaints,
  getComplaintById,
  updateComplaint,
  assignWorker,
  updateStatus,
  verifyResolution,
  analyzeComplaintWithAI,
  getComplaintAIAnalysis,
  reviewAIAnalysis,
  submitResolutionEvidence,
  submitCitizenFeedback
} from '../controllers/complaintController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { singleImageUpload } from '../middleware/uploadMiddleware.js';
import { complaintCreationLimiter, aiLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  createComplaintSchema,
  updateComplaintSchema,
  assignWorkerSchema,
  updateStatusSchema
} from '../validators/complaintValidator.js';
import { reviewAISchema } from '../validators/aiValidator.js';
import express from 'express';

const router = express.Router();

router.use(protect);

router.post(
  '/',
  requireRole('citizen', 'CITIZEN'),
  complaintCreationLimiter,
  singleImageUpload('image'),
  validate(createComplaintSchema),
  createComplaint
);

router.get('/my', requireRole('citizen', 'CITIZEN'), getMyComplaints);
router.get('/assigned', requireRole('worker', 'WORKER', 'admin', 'ADMIN'), getAssignedComplaints);
router.get('/', requireRole('admin', 'ADMIN'), getComplaints);

// Phase 4 AI Intelligence Routes
router.post('/:id/analyze', validateObjectId('id'), requireRole('admin', 'ADMIN'), aiLimiter, analyzeComplaintWithAI);
router.get('/:id/ai-analysis', validateObjectId('id'), getComplaintAIAnalysis);
router.patch('/:id/ai-review', validateObjectId('id'), requireRole('admin', 'ADMIN'), validate(reviewAISchema), reviewAIAnalysis);

// Resolution Evidence & Feedback
router.post('/:id/resolution-evidence', validateObjectId('id'), requireRole('worker', 'WORKER', 'admin', 'ADMIN'), singleImageUpload('image'), submitResolutionEvidence);
router.post('/:id/feedback', validateObjectId('id'), requireRole('citizen', 'CITIZEN'), submitCitizenFeedback);

router.get('/:id', validateObjectId('id'), getComplaintById);
router.patch('/:id', validateObjectId('id'), requireRole('admin', 'ADMIN'), validate(updateComplaintSchema), updateComplaint);
router.patch('/:id/assign', validateObjectId('id'), requireRole('admin', 'ADMIN'), validate(assignWorkerSchema), assignWorker);
router.patch('/:id/status', validateObjectId('id'), requireRole('worker', 'WORKER', 'admin', 'ADMIN'), validate(updateStatusSchema), updateStatus);
router.patch('/:id/verify', validateObjectId('id'), requireRole('citizen', 'CITIZEN'), verifyResolution);

export default router;
