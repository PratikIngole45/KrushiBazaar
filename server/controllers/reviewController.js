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

    // Update the profile of the reviewee (handle both userId and _id matching)
    await FarmerProfile.findOneAndUpdate(
      { $or: [{ userId: revieweeId }, { _id: revieweeId }] },
      { 'rating.average': roundedAvg, 'rating.count': count }
    );

    await BuyerProfile.findOneAndUpdate(
      { $or: [{ userId: revieweeId }, { _id: revieweeId }] },
      { 'rating.average': roundedAvg, 'rating.count': count }
    );
  }

  // Notify the reviewee
  let reviewerName = req.user.name;
  if (req.user.role === 'buyer') {
    const buyerProf = await BuyerProfile.findOne({ userId: req.user._id });
    reviewerName = buyerProf?.fullName || req.user.name;
  } else if (req.user.role === 'society') {
    reviewerName = req.user.companyName || req.user.name;
  } else if (req.user.role === 'farmer') {
    const farmerProf = await FarmerProfile.findOne({ userId: req.user._id });
    reviewerName = farmerProf?.fullName || req.user.name;
  }

  await createNotification(
    revieweeId,
    'review',
    'New Review Received',
    `${reviewerName || 'A user'} gave you a ${rating}-star review.`,
    `/${(reviewerRole || req.user.role) === 'buyer' ? 'farmer' : 'buyer'}/transactions`
  );

  res.status(201).json(review);
});

// @desc    Get reviews for a user
// @route   GET /api/reviews/user/:userId
// @access  Public
export const getUserReviews = asyncHandler(async (req, res, next) => {
  const reviews = await Review.find({ revieweeId: req.params.userId })
    .populate('reviewerId', 'name companyName role profileImage mobileNumber') 
    .populate('listingId', 'cropName cropVariety qualityGrade')
    .sort('-createdAt');

  // Enrich with BuyerProfile / FarmerProfile full name if user name is missing
  const enrichedReviews = await Promise.all(reviews.map(async (rev) => {
    const revObj = rev.toObject();
    if (revObj.reviewerId && !revObj.reviewerId.name && !revObj.reviewerId.companyName) {
      if (revObj.reviewerRole === 'buyer' || revObj.reviewerId.role === 'buyer') {
        const bp = await BuyerProfile.findOne({ userId: revObj.reviewerId._id });
        if (bp) {
          revObj.reviewerId.name = bp.fullName || bp.companyName;
          revObj.reviewerId.companyName = bp.companyName;
        }
      } else if (revObj.reviewerRole === 'farmer' || revObj.reviewerId.role === 'farmer') {
        const fp = await FarmerProfile.findOne({ userId: revObj.reviewerId._id });
        if (fp) {
          revObj.reviewerId.name = fp.fullName;
        }
      }
    }
    return revObj;
  }));

  res.status(200).json(enrichedReviews);
});
