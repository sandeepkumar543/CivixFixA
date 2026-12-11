import express from 'express';
import {
  getAdminDashboardStats,
  getAdminComplaints,
  getAdminComplaintById,
  assignAdminComplaint,
  updateAdminComplaintStatus,
  getAdminWorkers,
  getAdminCitizens,
  getAdminDepartments,
  getAdminNotifications,
  getAdminAuditLogs
} from '../controllers/adminController.js';
import { getDashboardAnalytics, exportComplaintsCSV } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

// Strict Admin Route Guard for all admin API endpoints
router.use(protect);
router.use(requireRole('admin', 'ADMIN'));

// Admin Dashboard & Stats
router.get('/dashboard', getAdminDashboardStats);
router.get('/analytics', getDashboardAnalytics);
router.get('/export', exportComplaintsCSV);
router.get('/audit-logs', getAdminAuditLogs);

// Complaint Management
router.get('/complaints', getAdminComplaints);
router.get('/complaints/:id', validateObjectId('id'), getAdminComplaintById);
router.patch('/complaints/:id/assign', validateObjectId('id'), assignAdminComplaint);
router.put('/complaints/:id/assign', validateObjectId('id'), assignAdminComplaint);
router.patch('/complaints/:id/status', validateObjectId('id'), updateAdminComplaintStatus);
router.put('/complaints/:id/status', validateObjectId('id'), updateAdminComplaintStatus);

// User / Citizen & Worker Management
router.get('/workers', getAdminWorkers);
router.get('/workers/:id', validateObjectId('id'), getAdminWorkers);
router.get('/users', getAdminCitizens);
router.get('/citizens', getAdminCitizens);
router.get('/users/:id', validateObjectId('id'), getAdminCitizens);

// Department Management
router.get('/departments', getAdminDepartments);

// Notifications
router.get('/notifications', getAdminNotifications);

export default router;
