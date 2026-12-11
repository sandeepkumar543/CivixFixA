import express from 'express';
import {
  getUsers,
  createWorker,
  getWorkersByDepartment,
  toggleUserStatus
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles(ROLES.ADMIN), getUsers);
router.post('/workers', authorizeRoles(ROLES.ADMIN), createWorker);
router.get('/workers', authorizeRoles(ROLES.ADMIN, ROLES.WORKER), getWorkersByDepartment);
router.patch('/:id/status', authorizeRoles(ROLES.ADMIN), toggleUserStatus);

export default router;
