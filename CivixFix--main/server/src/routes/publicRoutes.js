import express from 'express';
import { trackPublicComplaint, getPublicServices, getPublicOverview } from '../controllers/publicController.js';

const router = express.Router();

// Unauthenticated Public Complaint Tracking, Directory & Overview
router.get('/track/:referenceNumber', trackPublicComplaint);
router.get('/services', getPublicServices);
router.get('/overview', getPublicOverview);

export default router;
