import express from 'express';
import { getPriceRecommendation, getDashboardInsight, toggleWatchlist } from '../controllers/insightController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validatePriceRecommendationQuery } from '../middleware/validators.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', authorizeRoles('farmer'), getDashboardInsight);
router.post('/watchlist', authorizeRoles('farmer'), toggleWatchlist);
router.get('/price-recommendation', authorizeRoles('farmer'), validatePriceRecommendationQuery, getPriceRecommendation);

export default router;
