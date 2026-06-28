import mongoose from 'mongoose';
import Review from '../models/Review.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import asyncHandler from 'express-async-handler';
import { createNotification } from './notificationController.js';

// @desc    Create a new review
// @route   POST /api/reviews
// @access  Private
export const createReview = asyncHandler(async (req, res, next) => {
  const { revieweeId, listingId, rating, comment, reviewerRole } = req.body;
  const reviewerId = req.user._id;

  // Check if review already exists for this listing
  if (listingId) {
    const existingReview = await Review.findOne({ reviewerId, revieweeId, listingId });
    if (existingReview) {
      res.status(400);
      throw new Error('You have already reviewed this user for this listing');
    }
  }

  // Create review
  const review = await Review.create({
    reviewerId,
    revieweeId,
    listingId,
    rating,
    comment,
    reviewerRole
  });

  // Calculate new average rating
  const stats = await Review.aggregate([
    { $match: { revieweeId: new mongoose.Types.ObjectId(revieweeId) } },
    { $group: { _id: '$revieweeId', averageRating: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);

  if (stats.length > 0) {
    const { averageRating, count } = stats[0];
    const roundedAvg = Math.round(averageRating * 10) / 10;

    // Update the profile of the reviewee
    await FarmerProfile.findOneAndUpdate(
      { userId: revieweeId },
      { 'rating.average': roundedAvg, 'rating.count': count }
    );

    await BuyerProfile.findOneAndUpdate(
      { userId: revieweeId },
      { 'rating.average': roundedAvg, 'rating.count': count }
    );
  }

  // Notify the reviewee
  const reviewerName = req.user.role === 'buyer' 
    ? (await BuyerProfile.findOne({ userId: req.user._id }))?.fullName 
    : (await FarmerProfile.findOne({ userId: req.user._id }))?.fullName;

  await createNotification(
    revieweeId,
    'review',
    'New Review Received',
    `${reviewerName || 'A user'} gave you a ${rating}-star review.`,
    `/${reviewerRole === 'buyer' ? 'farmer' : 'buyer'}/transactions` // Arbitrary link for now, could be profile
  );

  res.status(201).json(review);
});

// @desc    Get reviews for a user
// @route   GET /api/reviews/user/:userId
// @access  Public
export const getUserReviews = asyncHandler(async (req, res, next) => {
  const reviews = await Review.find({ revieweeId: req.params.userId })
    .populate('reviewerId', 'fullName role') 
    .populate('listingId', 'cropName')
    .sort('-createdAt');

  res.status(200).json(reviews);
});
