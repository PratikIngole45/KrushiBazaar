import express from 'express';
import { getFarmerAnalytics, getBuyerAnalytics, getSocietyAnalytics } from '../controllers/analyticsController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/farmer', authorizeRoles('farmer'), getFarmerAnalytics);
router.get('/buyer', authorizeRoles('buyer'), getBuyerAnalytics);
router.get('/society', authorizeRoles('society'), getSocietyAnalytics);

export default router;
