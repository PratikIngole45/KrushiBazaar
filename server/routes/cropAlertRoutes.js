import express from 'express';
import { createCropAlert, getCropAlerts, deleteCropAlert } from '../controllers/cropAlertController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('buyer'));

router.route('/')
  .post(createCropAlert)
  .get(getCropAlerts);

router.route('/:id')
  .delete(deleteCropAlert);

export default router;
