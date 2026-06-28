import express from 'express';
import { createReview, getUserReviews } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js'; // I'll verify the middleware path

const router = express.Router();

router.post('/', protect, createReview);
router.get('/user/:userId', getUserReviews);

export default router;
