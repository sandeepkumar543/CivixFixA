import express from 'express';
import { getComments, addComment } from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/:complaintId', getComments);
router.post('/:complaintId', addComment);

export default router;
