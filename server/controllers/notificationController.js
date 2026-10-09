import asyncHandler from 'express-async-handler';
import Notification from '../models/Notification.js';
import { getIO } from '../config/io.js';

// @desc    Get logged in user's notifications
// @route   GET /api/notifications
// @access  Private
export const getNotifications = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

  const notifications = await Notification.find({ 
    userId: req.user._id,
    $or: [
      { isRead: false, createdAt: { $gte: thirtyDaysAgo } },
      { isRead: true, updatedAt: { $gte: twelveHoursAgo } }
    ]
  })
    .sort({ createdAt: -1 })
    .limit(50); // Get latest 50 notifications
    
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

// @desc    Mark all user's notifications as read (Delete them)
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { isRead: true }
  );

  res.json({ message: 'All notifications cleared' });
});

// Utility function to create a notification (to be used internally by other controllers)
export const createNotification = async (userId, type, title, message, link) => {
  try {
    // If it's a message, try to update existing unread notification from the same sender
    if (type === 'message') {
      const existingNotif = await Notification.findOne({
        userId,
        type,
        title,
        isRead: false
      });
      
      if (existingNotif) {
        existingNotif.message = message;
        existingNotif.createdAt = new Date(); // bump to top
        await existingNotif.save();
        
        const io = getIO();
        if (io) {
          io.to(userId.toString()).emit('new notification', existingNotif);
        }
        return;
      }
    }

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
