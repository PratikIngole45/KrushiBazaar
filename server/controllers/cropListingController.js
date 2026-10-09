import asyncHandler from 'express-async-handler';
import CropListing from '../models/CropListing.js';
import FarmerProfile from '../models/FarmerProfile.js';
import { createNotification } from './notificationController.js';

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
    status: 'listed',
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
  // Build query from request query params — only show society-verified, warehouse-published crops
  const query = { status: 'published' };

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
  console.log(`[getFarmerListings] Called by user: ${req.user._id}`);
  const farmer = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmer) {
    console.log(`[getFarmerListings] Farmer profile not found for user: ${req.user._id}`);
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  const listings = await CropListing.find({ farmerId: farmer._id })
    .populate('societyId', 'fullName companyName')
    .sort({ createdAt: -1 });

  console.log(`[getFarmerListings] Found ${listings.length} listings for farmer: ${farmer._id}`);
  res.json(listings);
});

// @desc    Get listing by ID
// @route   GET /api/listings/:id
// @access  Public
const getListingById = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id)
    .populate('farmerId', 'fullName rating profileImage address userId')
    .populate('societyId', 'name mobileNumber registrationDetails state district taluka village');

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

// @desc    Get all listed crops for society to browse
// @route   GET /api/listings/procurement/queue
// @access  Private/Society
const getProcurementQueue = asyncHandler(async (req, res) => {
  const pipelineStatuses = [
    'society_requested', 'farmer_delivered', 'inspected', 
    'graded', 'price_offered', 'farmer_accepted_price', 'farmer_rejected_price',
    'packaged', 'in_warehouse', 'published'
  ];
  
  const listings = await CropListing.find({ 
    $or: [
      { status: 'listed' },
      { status: { $in: pipelineStatuses }, societyId: req.user._id }
    ]
  })
    .populate('farmerId', 'fullName address contactNumber profileImage')
    .populate('userId', 'krushiId')
    .sort({ updatedAt: -1 });

  res.json(listings);
});

// @desc    Society sends a procurement request to farmer
// @route   PUT /api/listings/:id/society-request
// @access  Private/Society
const sendProcurementRequest = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }
  
  const { appointmentDate, appointmentTime } = req.body;
  
  listing.status = 'society_requested';
  listing.societyId = req.user._id;
  listing.inspectionDetails = {
    ...listing.inspectionDetails,
    appointmentDate,
    appointmentTime
  };
  await listing.save();

  // Emit real-time update to the farmer
  req.app.get('io').to(listing.userId.toString()).emit('listing_updated', listing);

  // Notify farmer
  const dateObj = new Date(appointmentDate);
  const formattedDate = dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  await createNotification(
    listing.userId,
    'listing_update',
    'Procurement Requested',
    `Society has requested procurement for your ${listing.cropName}. Appointment: ${formattedDate} at ${appointmentTime}.`,
    '/farmer/listings'
  );

  res.json(listing);
});

// @desc    Farmer marks crop as delivered to society
// @route   PUT /api/listings/:id/mark-delivered
// @access  Private
const markDelivered = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.status = 'farmer_delivered';
  await listing.save();

  // Emit real-time update to the society
  if (listing.societyId) {
    req.app.get('io').to(listing.societyId.toString()).emit('listing_updated', listing);
  }

  res.json(listing);
});

// @desc    Society inspects delivered crop
// @route   PUT /api/listings/:id/inspect
// @access  Private/Society
const inspectCrop = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.inspectionDetails = { ...req.body, inspectedAt: new Date() };
  listing.status = 'inspected';
  await listing.save();

  // Emit real-time update to the farmer
  req.app.get('io').to(listing.userId.toString()).emit('listing_updated', listing);
  
  // Emit to society for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  res.json(listing);
});

// @desc    Society grades inspected crop
// @route   PUT /api/listings/:id/grade
// @access  Private/Society
const gradeAndPriceCrop = asyncHandler(async (req, res) => {
  const { qualityGrade } = req.body;
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.qualityGrade = qualityGrade;
  listing.status = qualityGrade === 'Rejected' ? 'rejected' : 'graded';
  await listing.save();

  // Emit real-time update to the farmer
  req.app.get('io').to(listing.userId.toString()).emit('listing_updated', listing);

  // Emit to society for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  // Notify farmer
  const statusStr = qualityGrade === 'Rejected' ? 'Rejected' : 'Graded';
  await createNotification(
    listing.userId,
    'listing_update',
    `Crop ${statusStr}`,
    `Your ${listing.cropName} was ${statusStr.toLowerCase()} with quality: ${qualityGrade}.`,
    '/farmer/listings'
  );

  res.json(listing);
});

// @desc    Society sets final price and sends offer
// @route   PUT /api/listings/:id/send-offer
// @access  Private/Society
const sendFinalOffer = asyncHandler(async (req, res) => {
  const { expectedPrice, priceBreakdown } = req.body;
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.expectedPrice = expectedPrice;
  if (priceBreakdown) {
    listing.priceBreakdown = priceBreakdown;
  }
  listing.status = 'price_offered';
  await listing.save();

  // Emit real-time update to the farmer
  req.app.get('io').to(listing.userId.toString()).emit('listing_updated', listing);

  // Emit to society for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  // Notify farmer
  await createNotification(
    listing.userId,
    'listing_update',
    'Society Offer Received',
    `Society has offered ₹${expectedPrice} for your ${listing.cropName}.`,
    '/farmer/listings'
  );

  res.json(listing);
});

// @desc    Farmer accepts or rejects final price offer
// @route   PUT /api/listings/:id/respond-offer
// @access  Private/Farmer
const farmerRespondToOffer = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'accept' or 'reject'
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.status = action === 'accept' ? 'farmer_accepted_price' : 'farmer_rejected_price';
  await listing.save();

  // Emit real-time update to the society
  if (listing.societyId) {
    req.app.get('io').to(listing.societyId.toString()).emit('listing_updated', listing);
    
    const actionStr = action === 'accept' ? 'accepted' : 'rejected';
    await createNotification(
      listing.societyId,
      'listing_update',
      `Farmer ${actionStr.charAt(0).toUpperCase() + actionStr.slice(1)} Offer`,
      `Farmer ${actionStr} your price offer for ${listing.cropName}.`,
      '/society/procurement'
    );
  }

  res.json(listing);
});

// @desc    Society packages graded crop
// @route   PUT /api/listings/:id/package
// @access  Private/Society
const packageCrop = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.packagingDetails = { ...req.body, packagedAt: new Date() };
  listing.status = 'packaged';
  await listing.save();
  res.json(listing);
});

// @desc    Generate QR and store in warehouse
// @route   PUT /api/listings/:id/store
// @access  Private/Society
const generateQRAndStore = asyncHandler(async (req, res) => {
  const { warehouseLocation } = req.body;
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Generate QR containing all the required data
  const qrPayload = JSON.stringify({
    packageId: listing.packagingDetails?.packageId,
    farmerId: listing.farmerId,
    societyId: listing.societyId,
    grade: listing.qualityGrade,
    batch: listing.packagingDetails?.batchNumber,
    warehouse: warehouseLocation,
    packagedAt: listing.packagingDetails?.packagedAt
  });

  listing.warehouseLocation = warehouseLocation;
  listing.qrCode = qrPayload;
  listing.status = 'in_warehouse';
  await listing.save();
  res.json(listing);
});

// @desc    Package, Generate QR and store in warehouse
// @route   PUT /api/listings/:id/package-and-store
// @access  Private/Society
const packageAndStoreCrop = asyncHandler(async (req, res) => {
  const { packageId, batchNumber, weight, unit, warehouseLocation } = req.body;
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  listing.packagingDetails = { packageId, batchNumber, weight, unit, packagedAt: new Date() };
  listing.warehouseLocation = warehouseLocation;

  const qrPayload = JSON.stringify({
    packageId,
    farmerId: listing.farmerId,
    societyId: listing.societyId,
    grade: listing.qualityGrade,
    batch: batchNumber,
    warehouse: warehouseLocation,
    packagedAt: listing.packagingDetails.packagedAt
  });

  listing.qrCode = qrPayload;
  listing.status = 'in_warehouse';
  
  await listing.save();

  // Emit to society for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  res.json(listing);
});

// @desc    Get warehouse inventory
// @route   GET /api/listings/warehouse/inventory
// @access  Private/Society
const getWarehouseInventory = asyncHandler(async (req, res) => {
  const listings = await CropListing.find({ status: { $in: ['in_warehouse', 'published'] }, societyId: req.user._id })
    .populate('farmerId', 'fullName address contactNumber')
    .sort({ updatedAt: -1 });

  res.json(listings);
});

// @desc    Publish a warehouse crop to the marketplace
// @route   PUT /api/listings/:id/publish
// @access  Private/Society
const publishToMarketplace = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);

  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }

  if (listing.status !== 'in_warehouse') {
    res.status(400);
    throw new Error('Only warehouse crops can be published');
  }

  listing.status = 'published';
  await listing.save();

  // Emit to society for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  res.json(listing);
});

export { 
  createListing, 
  getListings, 
  getFarmerListings, 
  getListingById, 
  deleteListing, 
  getProcurementQueue, 
  sendProcurementRequest,
  markDelivered,
  inspectCrop,
  gradeAndPriceCrop,
  sendFinalOffer,
  farmerRespondToOffer,
  packageCrop,
  generateQRAndStore,
  packageAndStoreCrop,
  getWarehouseInventory, 
  publishToMarketplace 
};
