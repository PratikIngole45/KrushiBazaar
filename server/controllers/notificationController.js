import asyncHandler from 'express-async-handler';
import Notification from '../models/Notification.js';
import { getIO } from '../config/io.js';

// @desc    Get logged in user's notifications
// @route   GET /api/notifications
// @access  Private
export const getNotifications = asyncHandler(async (req, res) => {
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

  const notifications = await Notification.find({ 
    userId: req.user._id,
    createdAt: { $gte: twelveHoursAgo }
  })
    .sort('-createdAt')
    .limit(20); // Get latest 20 notifications
    
  res.json(notifications);
});

// @desc    Mark a single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }

  // Check ownership
  if (notification.userId.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error('Not authorized');
  }

  notification.isRead = true;
  await notification.save();

  res.json({ message: 'Notification marked as read' });
});

// @desc    Mark all user's notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({ message: 'All notifications marked as read' });
});

// Utility function to create a notification (to be used internally by other controllers)
export const createNotification = async (userId, type, title, message, link) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      link
    });

    const io = getIO();
    if (io) {
      io.to(userId.toString()).emit('new notification', notification);
    }
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};
