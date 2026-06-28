import express from 'express';
import { getPriceRecommendation } from '../controllers/insightController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/price-recommendation', authorizeRoles('farmer'), getPriceRecommendation);

export default router;
