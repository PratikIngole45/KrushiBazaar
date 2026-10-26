import asyncHandler from 'express-async-handler';
import CropListing from '../models/CropListing.js';
import FarmerProfile from '../models/FarmerProfile.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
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
    askingPrice,
    expectedPrice,
    minimumPrice,
    qualityGrade,
    isOrganic,
    pickupLocation,
    contactNumber,
    societyId,
    images
  } = req.body;

  // Single required asking price with safe fallback
  const resolvedAskingPrice = Number(askingPrice || expectedPrice || minimumPrice);
  if (!resolvedAskingPrice || resolvedAskingPrice <= 0) {
    res.status(400);
    throw new Error('Please enter a valid asking price for your crop');
  }

  // Get farmer profile with auto-create fallback
  let farmer = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmer) {
    farmer = await FarmerProfile.create({
      userId: req.user._id,
      fullName: req.user.name,
      mobileNumber: req.user.mobileNumber,
      totalListings: 0,
      address: {
        state: req.user.state || 'Maharashtra',
        district: req.user.district || '',
        taluka: req.user.taluka || '',
        village: req.user.village || ''
      }
    });
  }

  // Resolve contact number fallback
  const resolvedContact = contactNumber || req.user.mobileNumber || farmer?.mobileNumber || '9876543210';

  // Resolve societyId fallback if not provided
  let resolvedSocietyId = societyId;
  if (!resolvedSocietyId) {
    const defaultSociety = await User.findOne({ role: 'society' });
    if (defaultSociety) resolvedSocietyId = defaultSociety._id;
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
    askingPrice: resolvedAskingPrice,
    expectedPrice: resolvedAskingPrice,
    minimumPrice: resolvedAskingPrice,
    qualityGrade,
    isOrganic,
    pickupLocation,
    contactNumber: resolvedContact,
    societyId: resolvedSocietyId,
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
  let farmer = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmer) {
    farmer = await FarmerProfile.create({
      userId: req.user._id,
      fullName: req.user.name,
      mobileNumber: req.user.mobileNumber,
      totalListings: 0
    });
  }

  const listings = await CropListing.find({
    $or: [
      { farmerId: farmer._id },
      { userId: req.user._id }
    ]
  })
    .populate('societyId', 'fullName companyName name krushiId businessAddress district state taluka village pinCode mobileNumber email registrationDetails')
    .sort({ createdAt: -1 });

  // Enrich listings with buyer purchase/order info
  const listingIds = listings.map(l => l._id);
  const orders = await Order.find({ cropListingId: { $in: listingIds } }).select('cropListingId status paymentDetails totalPrice quantity createdAt');
  const orderMap = {};
  orders.forEach(o => {
    orderMap[o.cropListingId.toString()] = o;
  });

  const enrichedListings = listings.map(l => {
    const lObj = l.toObject();
    const relatedOrder = orderMap[l._id.toString()];
    if (relatedOrder) {
      lObj.hasBuyerOrder = true;
      lObj.isSold = true;
      lObj.order = relatedOrder;
      // If purchased/ordered, ensure it is classified as sold/completed
      if (['published', 'in_warehouse', 'packaged', 'farmer_accepted_price'].includes(lObj.status)) {
        lObj.status = 'sold';
      }
    }
    return lObj;
  });

  res.json(enrichedListings);
});

// Helper to fully populate crop listings across pipeline
const populateListingDetails = async (doc) => {
  if (!doc) return doc;
  return await doc.populate([
    { path: 'farmerId', select: 'fullName address contactNumber profileImage rating isVerified' },
    { path: 'userId', select: 'krushiId name mobileNumber' },
    { path: 'societyId', select: 'fullName companyName name krushiId businessAddress district state taluka village pinCode mobileNumber email registrationDetails' }
  ]);
};

// @desc    Get listing by ID
// @route   GET /api/listings/:id
// @access  Public
const getListingById = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id)
    .populate('farmerId', 'fullName rating profileImage address userId isVerified contactNumber')
    .populate('userId', 'name krushiId mobileNumber')
    .populate('societyId', 'fullName companyName name krushiId businessAddress district state taluka village pinCode mobileNumber email registrationDetails');

  if (listing) {
    res.json(listing);
  } else {
    res.status(404);
    throw new Error('Listing not found');
  }
});

// @desc    Update / Edit a crop listing
// @route   PUT /api/listings/:id
// @access  Private/Farmer
const updateListing = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);

  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }

  // Check if the user is the owner
  if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('User not authorized to update this listing');
  }

  // Prevent editing if already sold or completed
  if (['sold', 'completed'].includes(listing.status)) {
    res.status(400);
    throw new Error('Cannot edit a crop listing that has already been purchased or completed');
  }

  const {
    cropName,
    cropCategory,
    cropVariety,
    description,
    quantity,
    unit,
    askingPrice,
    expectedPrice,
    isOrganic,
    harvestDate,
    pickupLocation,
    contactNumber,
    whatsappNumber,
    images
  } = req.body;

  if (cropName) listing.cropName = cropName;
  if (cropCategory) listing.cropCategory = cropCategory;
  if (cropVariety !== undefined) listing.cropVariety = cropVariety;
  if (description !== undefined) listing.description = description;
  if (quantity) listing.quantity = Number(quantity);
  if (unit) listing.unit = unit;

  const resolvedPrice = askingPrice || expectedPrice;
  if (resolvedPrice) {
    listing.askingPrice = Number(resolvedPrice);
    listing.expectedPrice = Number(resolvedPrice);
  }

  if (isOrganic !== undefined) listing.isOrganic = Boolean(isOrganic);
  if (harvestDate) listing.harvestDate = new Date(harvestDate);
  if (contactNumber) listing.contactNumber = contactNumber;
  if (whatsappNumber !== undefined) listing.whatsappNumber = whatsappNumber;
  if (images && Array.isArray(images)) listing.images = images;

  if (pickupLocation && typeof pickupLocation === 'object') {
    listing.pickupLocation = {
      ...listing.pickupLocation,
      ...pickupLocation
    };
  }

  await listing.save();
  await populateListingDetails(listing);

  // Real-time socket updates
  const farmerRoom = listing.userId?._id ? listing.userId._id.toString() : listing.userId.toString();
  req.app.get('io').to(farmerRoom).emit('listing_updated', listing);

  if (listing.societyId) {
    const socRoom = listing.societyId?._id ? listing.societyId._id.toString() : listing.societyId.toString();
    req.app.get('io').to(socRoom).emit('listing_updated', listing);
  }

  res.json(listing);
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
  if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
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
    .populate('farmerId', 'fullName address contactNumber profileImage rating isVerified')
    .populate('userId', 'krushiId name mobileNumber')
    .populate('societyId', 'fullName companyName name krushiId businessAddress district state taluka village pinCode mobileNumber email registrationDetails')
    .sort({ updatedAt: -1 });

  res.json(listings);
});

// @desc    Society sends a procurement request to farmer
// @route   PUT /api/listings/:id/society-request
// @access  Private/Society
const sendProcurementRequest = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }
  
  const { appointmentDate, appointmentTime, receptionLocation, contactPhone } = req.body;
  
  // Resolve actual society profile details
  const societyUser = await User.findById(req.user._id);
  const locationParts = societyUser 
    ? [societyUser.businessAddress, societyUser.taluka, societyUser.district, societyUser.state].filter(Boolean)
    : [];
  const resolvedAddress = receptionLocation 
    || (societyUser && societyUser.businessAddress) 
    || (locationParts.length > 0 ? locationParts.join(', ') : 'APMC Market Yard Reception Center');

  listing.status = 'society_requested';
  listing.societyId = req.user._id;
  listing.inspectionDetails = {
    ...listing.inspectionDetails,
    appointmentDate,
    appointmentTime,
    procurementId: `PRC-${listing._id.toString().slice(-6).toUpperCase()}`,
    inspectionLocation: resolvedAddress,
    contactNumber: contactPhone || (societyUser ? societyUser.mobileNumber : '') || ''
  };

  if (!listing.warehouseLocation) listing.warehouseLocation = {};
  listing.warehouseLocation.address = resolvedAddress;

  await listing.save();
  await populateListingDetails(listing);

  // Emit real-time update to the farmer
  req.app.get('io').to(listing.userId._id ? listing.userId._id.toString() : listing.userId.toString()).emit('listing_updated', listing);

  // Notify farmer
  const dateObj = new Date(appointmentDate);
  const formattedDate = dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  await createNotification(
    listing.userId._id || listing.userId,
    'listing_update',
    'Procurement Requested',
    `Society has requested procurement for your ${listing.cropName}. Appointment: ${formattedDate} at ${appointmentTime}.`,
    '/farmer/my-listings?tab=requests'
  );

  res.json(listing);
});

// @desc    Farmer marks crop as delivered to society
// @route   PUT /api/listings/:id/mark-delivered
// @access  Private/Farmer
const markDelivered = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Farmer ownership authorization check
  if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the farmer who owns this listing can mark it as delivered');
  }

  listing.status = 'farmer_delivered';
  await listing.save();
  await populateListingDetails(listing);

  // Emit real-time update to the society
  if (listing.societyId) {
    const socRoom = listing.societyId._id ? listing.societyId._id.toString() : listing.societyId.toString();
    req.app.get('io').to(socRoom).emit('listing_updated', listing);
  }

  res.json(listing);
});

// @desc    Society inspects delivered crop
// @route   PUT /api/listings/:id/inspect
// @access  Private/Society
const inspectCrop = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can inspect this crop');
  }

  listing.inspectionDetails = { ...req.body, inspectedAt: new Date() };
  listing.status = 'inspected';
  await listing.save();
  await populateListingDetails(listing);

  // Emit real-time update to the farmer
  const farmerRoom = listing.userId._id ? listing.userId._id.toString() : listing.userId.toString();
  req.app.get('io').to(farmerRoom).emit('listing_updated', listing);
  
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

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can grade this crop');
  }

  let normalizedGrade = qualityGrade;
  if (typeof qualityGrade === 'string') {
    const trimmed = qualityGrade.trim().toUpperCase();
    if (trimmed === 'GRADE A') normalizedGrade = 'A';
    else if (trimmed === 'GRADE B') normalizedGrade = 'B';
    else if (trimmed === 'GRADE C') normalizedGrade = 'C';
    else if (trimmed === 'PREMIUM') normalizedGrade = 'Premium';
    else if (trimmed === 'REJECTED') normalizedGrade = 'Rejected';
  }

  listing.qualityGrade = normalizedGrade;
  listing.status = normalizedGrade === 'Rejected' ? 'rejected' : 'graded';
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
    '/farmer/my-listings'
  );

  res.json(listing);
});

// @desc    Society sets final price and evaluates against farmer asking price
// @route   PUT /api/listings/:id/send-offer
// @access  Private/Society
const sendFinalOffer = asyncHandler(async (req, res) => {
  const { expectedPrice, offeredPrice, priceBreakdown } = req.body;
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can make price offers');
  }

  const finalOfferedPrice = Number(offeredPrice || expectedPrice);
  const farmerAskingPrice = Number(listing.askingPrice || listing.expectedPrice || 0);

  listing.expectedPrice = finalOfferedPrice;
  listing.askingPrice = farmerAskingPrice || finalOfferedPrice;
  if (priceBreakdown) {
    listing.priceBreakdown = priceBreakdown;
  }

  let autoMatched = false;
  let responseCase = '';

  // Pricing Evaluation Rule:
  // If Society offer >= farmer expected/asking price:
  // Farmer gets equal or MORE than they entered.
  // Directly transition to marketplace (published) without sending any offer for farmer review!
  if (finalOfferedPrice >= farmerAskingPrice) {
    autoMatched = true;
    responseCase = finalOfferedPrice === farmerAskingPrice ? 'CASE_A_EQUAL' : 'CASE_C_HIGHER';
    listing.status = 'published';
    if (!listing.priceBreakdown) listing.priceBreakdown = {};
    listing.priceBreakdown.justificationText = finalOfferedPrice > farmerAskingPrice
      ? `Society offered ₹${finalOfferedPrice}/${listing.unit}, exceeding your expected rate of ₹${farmerAskingPrice}/${listing.unit}. Finalized and published to marketplace directly.`
      : `Society matched your expected rate of ₹${finalOfferedPrice}/${listing.unit}. Finalized and published to marketplace directly.`;

    await createNotification(
      listing.userId,
      'listing_update',
      'Price Approved & Live on Marketplace',
      `Society set the procurement price at ₹${finalOfferedPrice}/${listing.unit} (meets/exceeds your asking rate of ₹${farmerAskingPrice}). Your crop is now live on the marketplace for buyers!`,
      '/farmer/my-listings?tab=processing'
    );
  }
  // Case B: Society offer is lower than farmer asking price
  else {
    autoMatched = false;
    responseCase = 'CASE_B_LOWER';
    // Generate and send an offer to the farmer. Display society offered price alongside asking price.
    listing.status = 'price_offered';
    if (!listing.priceBreakdown) listing.priceBreakdown = {};
    listing.priceBreakdown.justificationText = `Society offer (₹${finalOfferedPrice}) is below farmer asking price (₹${farmerAskingPrice}). Sent for farmer review.`;

    await createNotification(
      listing.userId,
      'listing_update',
      'Society Price Offer Received',
      `Society offered ₹${finalOfferedPrice}/${listing.unit} for your ${listing.cropName} (Your Asking Price: ₹${farmerAskingPrice}). Please review to accept or reject.`,
      '/farmer/offers'
    );
  }

  await listing.save();
  await populateListingDetails(listing);

  // Emit real-time update to farmer and society
  const farmerRoom = listing.userId._id ? listing.userId._id.toString() : listing.userId.toString();
  req.app.get('io').to(farmerRoom).emit('listing_updated', listing);
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);

  res.json({
    listing,
    case: responseCase,
    autoMatched,
    offeredPrice: finalOfferedPrice,
    askingPrice: farmerAskingPrice
  });
});

// @desc    Farmer accepts or rejects final price offer (for Case B)
// @route   PUT /api/listings/:id/respond-offer
// @access  Private/Farmer
const farmerRespondToOffer = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'accept' or 'reject'
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Farmer ownership authorization check
  if (listing.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the listing owner can respond to this offer');
  }

  if (action === 'accept') {
    // If farmer accepts: update status and proceed directly to marketplace (packaging/warehouse removed!)
    listing.status = 'published';
  } else {
    // If farmer rejects: update status accordingly and do not proceed with offer
    listing.status = 'farmer_rejected_price';
  }
  await listing.save();
  await populateListingDetails(listing);

  // Emit real-time update to the society
  if (listing.societyId) {
    const socRoom = listing.societyId._id ? listing.societyId._id.toString() : listing.societyId.toString();
    req.app.get('io').to(socRoom).emit('listing_updated', listing);
    
    const actionStr = action === 'accept' ? 'accepted' : 'rejected';
    await createNotification(
      listing.societyId._id || listing.societyId,
      'listing_update',
      `Farmer ${actionStr.charAt(0).toUpperCase() + actionStr.slice(1)} Offer`,
      `Farmer ${actionStr} your price offer of ₹${listing.expectedPrice}/${listing.unit} for ${listing.cropName}.${action === 'accept' ? ' Crop is now live on the marketplace for buyers.' : ''}`,
      '/society/dashboard/grade'
    );
  }

  const farmerRoom = listing.userId._id ? listing.userId._id.toString() : listing.userId.toString();
  req.app.get('io').to(farmerRoom).emit('listing_updated', listing);
  res.json(listing);
});

// @desc    Society packages graded crop
// @route   PUT /api/listings/:id/package
// @access  Private/Society
const packageCrop = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);
  if (!listing) { res.status(404); throw new Error('Listing not found'); }

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can package this crop');
  }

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

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can store this crop');
  }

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

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can package and store this crop');
  }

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

// @desc    Publish a procured crop directly to the marketplace (warehouse requirement removed)
// @route   PUT /api/listings/:id/publish
// @access  Private/Society
const publishToMarketplace = asyncHandler(async (req, res) => {
  const listing = await CropListing.findById(req.params.id);

  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }

  // Society authorization check
  if (listing.societyId && listing.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can publish this crop');
  }

  listing.status = 'published';
  await listing.save();
  await populateListingDetails(listing);

  // Emit to society and farmer for cross-tab sync
  req.app.get('io').to(req.user._id.toString()).emit('listing_updated', listing);
  if (listing.userId) {
    const farmerRoom = listing.userId._id ? listing.userId._id.toString() : listing.userId.toString();
    req.app.get('io').to(farmerRoom).emit('listing_updated', listing);
  }

  res.json(listing);
});

export { 
  createListing, 
  getListings, 
  getFarmerListings, 
  getListingById, 
  updateListing,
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
