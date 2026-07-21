import express from 'express';
import { createCropAlert, getCropAlerts, deleteCropAlert } from '../controllers/cropAlertController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateCreateCropAlert, validateMongoId } from '../middleware/validators.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('buyer'));

router.route('/')
  .post(validateCreateCropAlert, createCropAlert)
  .get(getCropAlerts);

router.route('/:id')
  .delete(validateMongoId, deleteCropAlert);

export default router;
