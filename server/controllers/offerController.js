import asyncHandler from 'express-async-handler';
import Offer from '../models/Offer.js';
import CropListing from '../models/CropListing.js';
import Transaction from '../models/Transaction.js';
import BuyerProfile from '../models/BuyerProfile.js';
import FarmerProfile from '../models/FarmerProfile.js';
import Order from '../models/Order.js';
import { createNotification } from './notificationController.js';

// @desc    Create a new offer
// @route   POST /api/offers
// @access  Private (Buyer only)
export const createOffer = asyncHandler(async (req, res) => {
  const { listingId, offeredPrice, quantity, message } = req.body;

  const buyerProfile = await BuyerProfile.findOne({ userId: req.user._id });
  if (!buyerProfile) {
    res.status(404);
    throw new Error('Buyer profile not found');
  }

  const listing = await CropListing.findById(listingId);
  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }

  if (listing.status !== 'published') {
    res.status(400);
    throw new Error('This listing is no longer active on the marketplace');
  }

  // Check if buyer already has a pending offer for this listing
  const existingOffer = await Offer.findOne({
    listingId,
    buyerId: buyerProfile._id,
    status: 'pending'
  });

  if (existingOffer) {
    res.status(400);
    throw new Error('You already have a pending offer for this listing');
  }

  const offer = await Offer.create({
    listingId,
    buyerId: buyerProfile._id,
    farmerId: listing.farmerId,
    offeredPrice,
    quantity,
    message
  });

  // Update offer count on listing
  listing.offerCount += 1;
  await listing.save();

  // Notify the farmer (need userId, not profileId)
  const farmerProfileForNotif = await FarmerProfile.findById(listing.farmerId);
  if (farmerProfileForNotif) {
    const buyerName = buyerProfile.fullName || 'A buyer';
    await createNotification(
      farmerProfileForNotif.userId,
      'offer',
      `New Offer from ${buyerName}`,
      `You received an offer of ₹${offeredPrice} for your ${listing.cropName} (${quantity} ${listing.unit}).`,
      '/farmer/offers'
    );
  }

  res.status(201).json(offer);
});

// @desc    Get all offers for a farmer
// @route   GET /api/offers/farmer
// @access  Private (Farmer only)
export const getFarmerOffers = asyncHandler(async (req, res) => {
  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  
  if (!farmerProfile) {
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  const offers = await Offer.find({ farmerId: farmerProfile._id })
    .populate('listingId', 'cropName cropCategory quantity unit images status')
    .populate('buyerId', 'fullName companyName profileImage buyerType')
    .sort({ createdAt: -1 });

  res.json(offers);
});

// @desc    Get all offers created by a buyer
// @route   GET /api/offers/buyer
// @access  Private (Buyer only)
export const getBuyerOffers = asyncHandler(async (req, res) => {
  const buyerProfile = await BuyerProfile.findOne({ userId: req.user._id });
  
  if (!buyerProfile) {
    res.status(404);
    throw new Error('Buyer profile not found');
  }

  const offers = await Offer.find({ buyerId: buyerProfile._id })
    .populate('listingId', 'cropName cropCategory quantity unit images status')
    .populate('farmerId', 'fullName profileImage address')
    .sort({ createdAt: -1 });

  res.json(offers);
});

// @desc    Respond to an offer (accept/reject)
// @route   PUT /api/offers/:id/respond
// @access  Private (Farmer only)
export const respondToOffer = asyncHandler(async (req, res) => {
  const { status } = req.body; // 'accepted' or 'rejected'

  if (!['accepted', 'rejected'].includes(status)) {
    res.status(400);
    throw new Error('Invalid status');
  }

  const offer = await Offer.findById(req.params.id);

  if (!offer) {
    res.status(404);
    throw new Error('Offer not found');
  }

  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!farmerProfile || offer.farmerId.toString() !== farmerProfile._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to respond to this offer');
  }

  if (offer.status !== 'pending') {
    res.status(400);
    throw new Error(`Offer is already ${offer.status}`);
  }

  offer.status = status;
  await offer.save();

  if (status === 'accepted') {
    // 1. Mark listing as sold
    const listing = await CropListing.findById(offer.listingId);
    listing.status = 'sold';
    listing.soldTo = offer.buyerId;
    listing.soldPrice = offer.offeredPrice;
    listing.soldDate = Date.now();
    await listing.save();

    // 2. Reject all other pending offers for this listing
    await Offer.updateMany(
      { listingId: offer.listingId, status: 'pending', _id: { $ne: offer._id } },
      { $set: { status: 'rejected' } }
    );

    // 3. Create Transaction record
    await Transaction.create({
      listingId: offer.listingId,
      buyerId: offer.buyerId,
      farmerId: offer.farmerId,
      offerId: offer._id,
      finalPrice: offer.offeredPrice,
      quantity: offer.quantity,
      totalAmount: offer.offeredPrice * offer.quantity
    });
  }

  // Notify the buyer (need userId, not profileId)
  const listingForNotification = await CropListing.findById(offer.listingId).select('cropName');
  const buyerProfileForNotif = await BuyerProfile.findById(offer.buyerId);
  const statusCapitalized = status.charAt(0).toUpperCase() + status.slice(1);
  if (buyerProfileForNotif) {
    await createNotification(
      buyerProfileForNotif.userId,
      'offer',
      `Offer ${statusCapitalized}`,
      `Your offer for ${listingForNotification?.cropName || 'a crop'} was ${status} by the farmer.`,
      '/buyer/my-offers'
    );
  }

  res.json(offer);
});

// @desc    Get user transactions
// @route   GET /api/offers/transactions
// @access  Private
export const getTransactions = asyncHandler(async (req, res) => {
  let mappedTransactions = [];

  if (req.user.role === 'farmer') {
    // For farmers, a transaction is a listing they sold to the society
    const listings = await CropListing.find({
      userId: req.user._id,
      status: 'sold'
    }).populate('societyId', 'name mobileNumber');

    mappedTransactions = listings.map(listing => ({
      _id: listing._id,
      listingId: { cropName: listing.cropName, unit: listing.unit },
      buyerId: { fullName: listing.societyId?.name || 'Society' },
      finalPrice: listing.expectedPrice,
      quantity: listing.quantity,
      totalAmount: listing.expectedPrice * listing.quantity,
      dealDate: listing.soldDate || listing.updatedAt 
    }));
  } else if (req.user.role === 'buyer' || req.user.role === 'industry') {
    // For buyers, a transaction is an order they completed
    const orders = await Order.find({
      buyerId: req.user._id,
      status: { $in: ['delivered', 'buyer_paid_society', 'completed'] }
    }).populate('cropListingId', 'cropName unit').populate('societyId', 'name mobileNumber');

    mappedTransactions = orders.map(order => ({
      _id: order._id,
      listingId: { cropName: order.cropListingId?.cropName || 'Unknown Crop', unit: order.cropListingId?.unit || 'Quintal' },
      farmerId: { fullName: order.societyId?.name || 'Society' },
      finalPrice: order.totalPrice / order.quantity,
      quantity: order.quantity,
      totalAmount: order.totalPrice,
      dealDate: order.paymentDetails?.buyerToSocietyDate || order.updatedAt
    }));
  } else {
    return res.status(403).json({ message: 'Not authorized' });
  }

  mappedTransactions.sort((a, b) => new Date(b.dealDate) - new Date(a.dealDate));

  res.json(mappedTransactions);
});
