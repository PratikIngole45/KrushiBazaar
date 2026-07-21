import express from 'express';
import { submitAppeal, getAppeals, resolveAppeal } from '../controllers/appealController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateSubmitAppeal, validateMongoId } from '../middleware/validators.js';

const router = express.Router();

// Public route to submit an appeal
router.post('/', validateSubmitAppeal, submitAppeal);

// Admin only routes for managing appeals
router.get('/', protect, authorizeRoles('admin'), getAppeals);
router.put('/:id/resolve', protect, authorizeRoles('admin'), validateMongoId, resolveAppeal);

export default router;
