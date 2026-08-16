import asyncHandler from 'express-async-handler';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';

// @desc    Get all chats for a user
// @route   GET /api/chat
// @access  Private
export const getChats = asyncHandler(async (req, res) => {
  const chats = await Chat.find({
    'participants.userId': req.user._id
  })
    .sort({ updatedAt: -1 })
    .populate('participants.userId', 'role mobileNumber')
    .populate('listingId', 'cropName');

  // Enhance chats with profile details of the OTHER participant
  const enhancedChats = await Promise.all(
    chats.map(async (chat) => {
      const otherParticipant = chat.participants.find(
        (p) => p.userId._id.toString() !== req.user._id.toString()
      );

      let profileData = null;
      if (otherParticipant) {
        const otherRole = otherParticipant.role || otherParticipant.userId?.role;
        const otherUserId = otherParticipant.userId._id || otherParticipant.userId;

        if (otherRole === 'farmer') {
          profileData = await FarmerProfile.findOne({ userId: otherUserId }).select('fullName profileImage');
        } else if (otherRole === 'buyer') {
          profileData = await BuyerProfile.findOne({ userId: otherUserId }).select('fullName companyName profileImage');
        }

        // For society/industry/admin, or if no profile was found via role-specific lookup
        if (!profileData && ['society', 'industry', 'admin'].includes(otherRole)) {
          const otherUser = await User.findById(otherUserId).select('name registrationDetails krushiId');
          if (otherUser) {
            const displayName = otherUser.name || otherUser.registrationDetails?.entityName || otherUser.krushiId || 'Unknown';
            profileData = {
              fullName: displayName,
              companyName: displayName,
              profileImage: null
            };
          }
        }

        // Final fallback — if profileData is STILL null, try loading the User directly
        if (!profileData) {
          const otherUser = await User.findById(otherUserId).select('name krushiId role');
          if (otherUser) {
            profileData = {
              fullName: otherUser.name || otherUser.krushiId || 'User',
              companyName: otherUser.name || null,
              profileImage: null
            };
          }
        }
      }

      return {
        ...chat._doc,
        otherParticipant: profileData,
      };
    })
  );

  res.json(enhancedChats);
});

// @desc    Get chat history for a specific chat
// @route   GET /api/chat/:id/messages
// @access  Private
export const getChatMessages = asyncHandler(async (req, res) => {
  const chatId = req.params.id;

  const chat = await Chat.findById(chatId);
  if (!chat) {
    res.status(404);
    throw new Error('Chat not found');
  }

  // Verify user is a participant
  const isParticipant = chat.participants.some(
    (p) => p.userId.toString() === req.user._id.toString()
  );

  if (!isParticipant) {
    res.status(403);
    throw new Error('Not authorized to view this chat');
  }

  const messages = await Message.find({ chatId }).sort({ createdAt: 1 });

  // Mark as read and update retention expiry
  const seenRetentionDays = parseInt(process.env.MESSAGE_SEEN_RETENTION_DAYS) || 3;
  const newExpiresAt = new Date();
  newExpiresAt.setDate(newExpiresAt.getDate() + seenRetentionDays);

  await Message.updateMany(
    { chatId, senderId: { $ne: req.user._id }, isRead: false },
    { 
      $set: { 
        isRead: true,
        status: 'seen',
        seenAt: new Date()
      },
      $min: {
        expiresAt: newExpiresAt
      }
    }
  );

  res.json(messages);
});

// @desc    Create or access a chat
// @route   POST /api/chat
// @access  Private
export const accessChat = asyncHandler(async (req, res) => {
  const { otherUserId, listingId } = req.body;

  if (!otherUserId) {
    res.status(400);
    throw new Error('otherUserId is required');
  }

  // Check if chat already exists
  let query = {
    $and: [
      { 'participants.userId': req.user._id },
      { 'participants.userId': otherUserId },
    ],
  };

  // If listing context is provided, try to find a chat for this specific listing
  if (listingId) {
    query.listingId = listingId;
  }

  const existingChat = await Chat.findOne(query)
    .populate('participants.userId', 'role')
    .populate('listingId', 'cropName');

  if (existingChat) {
    res.json(existingChat);
    return;
  }

  // Create new chat
  const otherUser = await User.findById(otherUserId);
  if (!otherUser) {
    res.status(404);
    throw new Error('User not found');
  }

  const newChat = await Chat.create({
    participants: [
      { userId: req.user._id, role: req.user.role },
      { userId: otherUserId, role: otherUser.role },
    ],
    listingId: listingId || undefined,
  });

  const fullChat = await Chat.findById(newChat._id)
    .populate('participants.userId', 'role')
    .populate('listingId', 'cropName');

  res.status(201).json(fullChat);
});
