import asyncHandler from 'express-async-handler';
import BuyerProfile from '../models/BuyerProfile.js';

// @desc    Toggle saving/unsaving a crop listing
// @route   POST /api/saved-listings/:id/toggle
// @access  Private (Buyer)
export const toggleSavedListing = asyncHandler(async (req, res) => {
  const buyer = await BuyerProfile.findOne({ userId: req.user._id });

  if (!buyer) {
    res.status(404);
    throw new Error('Buyer profile not found');
  }

  const listingId = req.params.id;
  const isSaved = buyer.savedListings.includes(listingId);

  if (isSaved) {
    // Unsave
    buyer.savedListings = buyer.savedListings.filter(id => id.toString() !== listingId);
  } else {
    // Save
    buyer.savedListings.push(listingId);
  }

  await buyer.save();

  res.json({
    message: isSaved ? 'Listing removed from saved' : 'Listing saved successfully',
    savedListings: buyer.savedListings
  });
});

// @desc    Get user's saved listings
// @route   GET /api/saved-listings
// @access  Private (Buyer)
export const getSavedListings = asyncHandler(async (req, res) => {
  const buyer = await BuyerProfile.findOne({ userId: req.user._id })
    .populate({
      path: 'savedListings',
      populate: {
        path: 'farmerId',
        select: 'fullName rating profileImage'
      }
    });

  if (!buyer) {
    res.status(404);
    throw new Error('Buyer profile not found');
  }

  res.json(buyer.savedListings);
});
