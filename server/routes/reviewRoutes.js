import express from 'express';
import { createReview, getUserReviews } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateCreateReview, validateUserIdParam } from '../middleware/validators.js';

const router = express.Router();

router.post('/', protect, validateCreateReview, createReview);
router.get('/user/:userId', validateUserIdParam, getUserReviews);

export default router;
