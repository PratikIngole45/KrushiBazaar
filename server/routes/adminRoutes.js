import express from 'express';
import { getSystemStats, getUsers, toggleUserStatus } from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateMongoId } from '../middleware/validators.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorizeRoles('admin'));

router.get('/stats', getSystemStats);
router.get('/users', getUsers);
router.put('/users/:id/status', validateMongoId, toggleUserStatus);

export default router;
