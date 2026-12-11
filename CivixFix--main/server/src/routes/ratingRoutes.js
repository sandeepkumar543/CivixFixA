import express from 'express';
import { createRating, getRatingByComplaint } from '../controllers/ratingController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/:complaintId', createRating);
router.get('/:complaintId', getRatingByComplaint);

export default router;
