import express from 'express';
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../controllers/departmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = express.Router();

router.get('/', getDepartments);

router.use(protect);
router.post('/', authorizeRoles(ROLES.ADMIN), createDepartment);
router.put('/:id', authorizeRoles(ROLES.ADMIN), updateDepartment);
router.delete('/:id', authorizeRoles(ROLES.ADMIN), deleteDepartment);

export default router;
