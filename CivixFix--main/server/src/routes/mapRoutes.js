import express from 'express';
import rateLimit from 'express-rate-limit';
import { getMapComplaints, getNearbyComplaints, getHeatmapData } from '../controllers/mapController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

const mapLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many map requests, please try again later.' }
});

router.use(mapLimiter);

router.get('/complaints', protect, getMapComplaints);
router.get('/nearby', protect, getNearbyComplaints);
router.get('/heatmap', protect, authorize('admin'), getHeatmapData);

export default router;
