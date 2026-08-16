import express from 'express';
import asyncHandler from 'express-async-handler';
import Announcement from '../models/Announcement.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get announcements for the logged-in user's role
// @route   GET /api/announcements
// @access  Private
router.get('/', protect, asyncHandler(async (req, res) => {
  const userRole = req.user.role;
  const announcements = await Announcement.find({
    targetRole: { $in: ['all', userRole] }
  }).sort({ createdAt: -1 }).limit(10); // Show latest 10
  
  res.json(announcements);
}));

export default router;
