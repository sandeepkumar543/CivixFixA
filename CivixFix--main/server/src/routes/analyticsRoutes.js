import express from 'express';
import {
  getOverviewMetrics,
  getComplaintsByCategory,
  getComplaintsByDepartment,
  getAreaStatistics,
  getDashboardAnalytics,
  exportComplaintsCSV
} from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', authorize('admin'), getDashboardAnalytics);
router.get('/export', authorize('admin'), exportComplaintsCSV);

router.get('/overview', getOverviewMetrics);
router.get('/by-category', getComplaintsByCategory);
router.get('/by-department', getComplaintsByDepartment);
router.get('/area-stats', getAreaStatistics);

export default router;
