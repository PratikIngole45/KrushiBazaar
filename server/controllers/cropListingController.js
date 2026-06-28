import asyncHandler from 'express-async-handler';
import CropListing from '../models/CropListing.js';
import FarmerProfile from '../models/FarmerProfile.js';

// @desc    Create a new crop listing
// @route   POST /api/listings
// @access  Private/Farmer
const createListing = asyncHandler(async (req, res) => {
  const {
    cropName,
    cropCategory,
    cropVariety,
    description,
    quantity,
    unit,
    expectedPrice,
    minimumPrice,
    qualityGrade,
    isOrganic,
    pickupLocation,
    contactNumber,
    images
  } = req.body;

  // Get farmer profile
  const farmer = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmer) {
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  const listing = await CropListing.create({
    farmerId: farmer._id,
    userId: req.user._id,
    cropName,
    cropCategory,
    cropVariety,
    description,
    quantity,
    unit,
    expectedPrice,
    minimumPrice,
    qualityGrade,
    isOrganic,
    pickupLocation,
    contactNumber,
    images,
    status: 'active',
    // Set auto expiry for 30 days
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  });

  // Update farmer stats
  farmer.totalListings += 1;
  await farmer.save();

  res.status(201).json(listing);
});

// @desc    Get all active listings (for marketplace)
// @route   GET /api/listings
// @access  Public
const getListings = asyncHandler(async (req, res) => {
  // Build query from request query params
  const query = { status: 'active' };
  
  if (req.query.category) {
    query.cropCategory = req.query.category;
  }
  
  if (req.query.search) {
    query.$text = { $search: req.query.search };
  }

  if (req.query.organic === 'true') {
    query.isOrganic = true;
  }

  // Handle geospatial queries if location is provided
  if (req.query.lat && req.query.lng) {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const maxDistance = parseFloat(req.query.maxDistance) || 50; // default to 50 km if not provided
    
    // Radians = distance in km / earth radius in km (approx 6378.1)
    query['pickupLocation.coordinates'] = {
      $geoWithin: {
        $centerSphere: [[lng, lat], maxDistance / 6378.1]
      }
    };
  }

  // Populate farmer details to show in the UI
  const listings = await CropListing.find(query)
    .populate('farmerId', 'fullName rating profileImage')
    .sort({ createdAt: -1 });

  // Mock Demand Prediction Logic: Assign higher demand score to specific high-demand crops
  const highDemandCrops = ['soybean', 'cotton', 'onion'];
  const listingsWithDemand = listings.map(listing => {
    let demandScore = 50; // Base score
    if (listing.cropName && highDemandCrops.includes(listing.cropName.toLowerCase())) {
      demandScore = Math.floor(Math.random() * 20) + 80; // 80-100
    } else {
      demandScore = Math.floor(Math.random() * 30) + 40; // 40-70
    }
    
    // Convert mongoose document to plain object to inject the new field
    const listingObj = listing.toObject();
    listingObj.demandScore = demandScore;
    return listingObj;
  });

  res.json(listingsWithDemand);
});

// @desc    Get logged in farmer's listings
// @route   GET /api/listings/my-listings
// @access  Private/Farmer
const getFarmerListings = asyncHandler(async (req, res) => {
  const farmer = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmer) {
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  const listings = await CropListing.find({ farmerId: farmer._id })
    .sort({ createdAt: -1 });

  res.json(listings);
});

// @desc    Get listing by ID
// @route   GET /api/listings/:id
// @access  Public
const getListingById = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id)
    .populate('farmerId', 'fullName rating profileImage address');

  if (listing) {
    res.json(listing);
  } else {
    res.status(404);
    throw new Error('Listing not found');
  }
});

// @desc    Delete a listing
// @route   DELETE /api/listings/:id
// @access  Private/Farmer
const deleteListing = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);

  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }

  // Check if the user is the owner
  if (listing.userId.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error('User not authorized to delete this listing');
  }

  await listing.deleteOne();

  // Optionally update farmer stats
  const farmer = await FarmerProfile.findOne({ userId: req.user._id });
  if (farmer) {
    farmer.totalListings = Math.max(0, farmer.totalListings - 1);
    await farmer.save();
  }

  res.json({ message: 'Listing removed' });
});

export { createListing, getListings, getFarmerListings, getListingById, deleteListing };
