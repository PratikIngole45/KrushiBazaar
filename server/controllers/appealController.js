import asyncHandler from 'express-async-handler';
import Appeal from '../models/Appeal.js';
import User from '../models/User.js';

// @desc    Submit a suspension appeal
// @route   POST /api/appeals
// @access  Public
export const submitAppeal = asyncHandler(async (req, res) => {
  const { mobileNumber, message } = req.body;

  if (!mobileNumber || !message) {
    res.status(400);
    throw new Error('Please provide both mobile number and message');
  }

  // Optional: Verify the user exists and is actually suspended
  const user = await User.findOne({ mobileNumber });
  if (!user) {
    res.status(404);
    throw new Error('User not found with this mobile number');
  }

  if (user.isActive) {
    res.status(400);
    throw new Error('Your account is currently active. You do not need to appeal.');
  }

  // Prevent multiple pending appeals
  const existingAppeal = await Appeal.findOne({ mobileNumber, status: 'pending' });
  if (existingAppeal) {
    res.status(400);
    throw new Error('You already have a pending appeal under review.');
  }

  const appeal = await Appeal.create({
    mobileNumber,
    message
  });

  res.status(201).json({ message: 'Appeal submitted successfully', appeal });
});

// @desc    Get all pending appeals
// @route   GET /api/appeals
// @access  Private/Admin
export const getAppeals = asyncHandler(async (req, res) => {
  const appeals = await Appeal.find({ status: 'pending' }).sort('-createdAt');
  res.json(appeals);
});

// @desc    Resolve an appeal
// @route   PUT /api/appeals/:id/resolve
// @access  Private/Admin
export const resolveAppeal = asyncHandler(async (req, res) => {
  const appeal = await Appeal.findById(req.params.id);

  if (!appeal) {
    res.status(404);
    throw new Error('Appeal not found');
  }

  appeal.status = 'resolved';
  await appeal.save();

  // Automatically reactivate the user
  const user = await User.findOne({ mobileNumber: appeal.mobileNumber });
  if (user) {
    await User.findByIdAndUpdate(user._id, { isActive: true });
  }

  res.json({ message: 'Appeal marked as resolved and user activated', appeal });
});
